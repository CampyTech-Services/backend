import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { ChatNotificationOutboundPortService, EmailNotificationOutboundPortService } from '@/common/notification/application/ports/outbound';
import { LoggerPortService } from '@/common/logger';
import {
  InitiatePaymentDto,
  NormalizedPaymentPayload,
  PaymentInitiationResponse,
  PaymentProviderCode,
  PaymentStatusCode,
  PaymentTransactionRecord,
  PaymentWebhookRequest,
  PaymentWebhookResponse,
} from '@/modules/payment/domain';
import { PaymentInboundPortService } from '../ports/inbound/payment-inbound.port.service';
import { PaymentProviderFactoryOutboundPortService, PaymentRepositoryOutboundPortService, ProductAccessPolicyOutboundPortService } from '../ports/outbound';

@Injectable()
export class PaymentService implements PaymentInboundPortService {
  private readonly context = 'PaymentService';

  constructor(
    private readonly paymentRepository: PaymentRepositoryOutboundPortService,
    private readonly paymentProviderFactory: PaymentProviderFactoryOutboundPortService,
    private readonly productAccessPolicy: ProductAccessPolicyOutboundPortService,
    private readonly chatNotifier: ChatNotificationOutboundPortService,
    private readonly emailNotifier: EmailNotificationOutboundPortService,
    private readonly logger: LoggerPortService,
  ) {}

  async initiatePayment(dto: InitiatePaymentDto): Promise<PaymentInitiationResponse> {
    const payload = this.normalizePaymentPayload(dto);
    await this.productAccessPolicy.assertProductIsOpen(payload.productType);
    const paymentProvider = this.paymentProviderFactory.resolve(dto.provider);

    const reference = this.createReference(payload.productType);

    this.logger.info('Payment initiation started', this.context, {
      provider: paymentProvider.provider,
      reference,
      productType: payload.productType,
      amount: payload.amount,
      currency: payload.currency,
      customerEmail: payload.customerEmail,
    });

    let transaction = await this.paymentRepository.createPending({
      ...payload,
      provider: paymentProvider.provider,
      reference,
    });

    await this.recordEvent({
      provider: paymentProvider.provider,
      reference,
      eventType: 'payment.created',
      status: 'PENDING',
      payload: this.maskPaymentPayload(payload),
    });

    try {
      const providerResult = await paymentProvider.initiatePayment({
        reference,
        amount: payload.amount,
        currency: payload.currency,
        customerEmail: payload.customerEmail,
        customerName: payload.customerName,
        callbackUrl: payload.callbackUrl,
        metadata: payload.metadata,
      });

      transaction = await this.paymentRepository.markInitiated(transaction.id, providerResult.checkoutUrl, providerResult.raw);

      await this.recordEvent({
        provider: providerResult.provider,
        reference,
        eventType: 'payment.provider_initiated',
        status: providerResult.status,
        payload: providerResult.raw,
      });

      this.logger.info('Payment initiation completed', this.context, {
        provider: providerResult.provider,
        reference,
        status: transaction.status,
        hasCheckoutUrl: Boolean(transaction.checkoutUrl),
      });

      return this.toInitiationResponse(transaction);
    } catch (error) {
      this.logger.error('Payment provider initiation failed', error as Error, this.context);

      await this.recordEvent({
        provider: paymentProvider.provider,
        reference,
        eventType: 'payment.provider_initiation_failed',
        status: 'FAILED',
        payload: this.errorToPayload(error),
      });

      try {
        transaction = await this.paymentRepository.updateStatusByReference(reference, 'FAILED', this.errorToPayload(error));
      } catch (updateError) {
        this.logger.error('Unable to mark failed payment initiation', updateError as Error, this.context);
      }

      await this.notifyPaymentIssue(transaction, 'Payment provider initiation failed', this.errorToPayload(error));
      throw error;
    }
  }

  async initiateSquadPayment(dto: InitiatePaymentDto): Promise<PaymentInitiationResponse> {
    return this.initiatePayment(dto);
  }

  async verifyPayment(reference: string): Promise<PaymentInitiationResponse> {
    const normalizedReference = this.normalizeReference(reference);

    this.logger.info('Payment verification started', this.context, {
      provider: this.paymentProviderFactory.resolve().provider,
      reference: normalizedReference,
    });

    const existingTransaction = await this.requireTransaction(normalizedReference);
    const paymentProvider = this.paymentProviderFactory.resolve(existingTransaction.provider);
    const providerResult = await paymentProvider.verifyPayment(normalizedReference);
    const transaction = await this.paymentRepository.updateStatusByReference(normalizedReference, providerResult.status, providerResult.raw);

    await this.recordEvent({
      provider: providerResult.provider,
      reference: normalizedReference,
      eventType: 'payment.provider_verified',
      status: providerResult.status,
      payload: providerResult.raw,
    });

    await this.notifyForTerminalStatus(transaction, providerResult.message, providerResult.raw);

    this.logger.info('Payment verification completed', this.context, {
      reference: normalizedReference,
      previousStatus: existingTransaction.status,
      status: transaction.status,
    });

    return this.toInitiationResponse(transaction);
  }

  async verifySquadPayment(reference: string): Promise<PaymentInitiationResponse> {
    return this.verifyPayment(reference);
  }

  async getPaymentStatus(reference: string): Promise<PaymentInitiationResponse> {
    const normalizedReference = this.normalizeReference(reference);
    const transaction = await this.requireTransaction(normalizedReference);

    return this.toInitiationResponse(transaction);
  }

  async handlePaymentWebhook(provider: PaymentProviderCode, payload: Omit<PaymentWebhookRequest, 'provider'>): Promise<PaymentWebhookResponse> {
    const webhookPayload: PaymentWebhookRequest = { ...payload, provider };

    this.logger.info('Payment webhook received', this.context, {
      provider,
      headers: this.safeHeaderSummary(payload.headers),
    });

    await this.recordEvent({
      provider,
      eventType: 'payment.webhook.received',
      payload: payload.body,
      headers: this.safeHeaderSummary(payload.headers),
    });

    const paymentProvider = this.paymentProviderFactory.resolve(provider);
    const parsedWebhook = await paymentProvider.parseWebhook(webhookPayload);

    await this.recordEvent({
      provider: parsedWebhook.provider,
      reference: parsedWebhook.reference || undefined,
      eventType: `payment.webhook.${parsedWebhook.eventType || 'parsed'}`,
      status: parsedWebhook.status,
      payload: parsedWebhook.raw,
      headers: this.safeHeaderSummary(payload.headers),
    });

    if (!parsedWebhook.isValid) {
      this.logger.warn('Payment webhook signature validation failed', this.context, {
        provider,
        reference: parsedWebhook.reference,
        eventType: parsedWebhook.eventType,
      });
      throw new BadRequestException('Invalid payment webhook signature');
    }

    if (!parsedWebhook.reference) {
      this.logger.warn('Payment webhook was missing a transaction reference', this.context, {
        provider,
        eventType: parsedWebhook.eventType,
      });
      throw new BadRequestException('Payment webhook reference is required');
    }

    const transaction = await this.paymentRepository.updateStatusByReference(parsedWebhook.reference, parsedWebhook.status, parsedWebhook.raw);

    await this.notifyForTerminalStatus(transaction, parsedWebhook.message, parsedWebhook.raw);

    this.logger.info('Payment webhook processed', this.context, {
      provider,
      reference: parsedWebhook.reference,
      status: parsedWebhook.status,
      eventType: parsedWebhook.eventType,
    });

    return {
      received: true,
      reference: parsedWebhook.reference,
      status: parsedWebhook.status,
      eventType: parsedWebhook.eventType,
      message: parsedWebhook.message,
    };
  }

  private normalizePaymentPayload(dto: InitiatePaymentDto): NormalizedPaymentPayload {
    const amount = Number(dto.amount);
    const customerEmail = dto.customerEmail?.trim().toLowerCase();
    const title = dto.title?.trim();
    const productType = dto.productType;

    if (!productType) {
      throw new BadRequestException('productType is required');
    }

    if (!title) {
      throw new BadRequestException('title is required');
    }

    if (!customerEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail)) {
      throw new BadRequestException('A valid customerEmail is required');
    }

    if (!Number.isFinite(amount) || amount < 100) {
      throw new BadRequestException('amount must be at least 100 NGN');
    }

    return {
      productType,
      productId: dto.productId?.trim() || undefined,
      title,
      description: dto.description?.trim() || undefined,
      amount,
      currency: (dto.currency?.trim().toUpperCase() || 'NGN').slice(0, 8),
      customerName: dto.customerName?.trim() || undefined,
      customerEmail,
      customerPhone: dto.customerPhone?.trim() || undefined,
      callbackUrl: dto.callbackUrl?.trim() || undefined,
      metadata: dto.metadata || {},
    };
  }

  private normalizeReference(reference: string): string {
    const normalizedReference = reference?.trim();

    if (!normalizedReference) {
      throw new BadRequestException('reference is required');
    }

    return normalizedReference;
  }

  private createReference(productType: string): string {
    return `campy_${productType.toLowerCase()}_${Date.now()}_${randomUUID().slice(0, 8)}`;
  }

  private async requireTransaction(reference: string): Promise<PaymentTransactionRecord> {
    const transaction = await this.paymentRepository.findByReference(reference);

    if (!transaction) {
      throw new NotFoundException('Payment transaction was not found');
    }

    return transaction;
  }

  private toInitiationResponse(transaction: PaymentTransactionRecord): PaymentInitiationResponse {
    return {
      id: transaction.id,
      provider: transaction.provider,
      reference: transaction.reference,
      status: transaction.status,
      checkoutUrl: transaction.checkoutUrl,
      amount: transaction.amount,
      currency: transaction.currency,
    };
  }

  private async notifyForTerminalStatus(transaction: PaymentTransactionRecord, providerMessage?: string, providerRaw?: unknown): Promise<void> {
    if (transaction.status === 'FAILED' || transaction.status === 'CANCELLED') {
      await this.notifyPaymentIssue(transaction, providerMessage || 'Payment failed or was cancelled', providerRaw);
      await this.notifyCustomer(
        transaction,
        'Payment could not be completed',
        `We could not complete your payment for ${transaction.title}. Please try again or contact CampyTech support if you were debited.`,
      );
      return;
    }

    if (transaction.status === 'PAID') {
      await this.notifyCustomer(
        transaction,
        'Payment received',
        `Your payment for ${transaction.title} was received successfully. We are processing the next step now.`,
      );
    }
  }

  private async notifyPaymentIssue(transaction: PaymentTransactionRecord, reason: string, providerRaw?: unknown): Promise<void> {
    try {
      await this.chatNotifier.send({
        title: 'CampyTech payment issue',
        severity: 'error',
        text: reason,
        details: {
          provider: transaction.provider,
          reference: transaction.reference,
          status: transaction.status,
          productType: transaction.productType,
          productId: transaction.productId,
          title: transaction.title,
          amount: transaction.amount,
          currency: transaction.currency,
          customerName: transaction.customerName,
          customerEmail: transaction.customerEmail,
          customerPhone: transaction.customerPhone,
          providerMessage: this.providerMessage(providerRaw),
          providerRaw,
        },
      });
    } catch (notificationError) {
      this.logger.error('Payment issue notification failed', notificationError as Error, this.context);
    }
  }

  private async notifyCustomer(transaction: PaymentTransactionRecord, subject: string, text: string): Promise<void> {
    try {
      await this.emailNotifier.send({
        to: transaction.customerEmail,
        subject,
        text,
        metadata: {
          reference: transaction.reference,
          status: transaction.status,
          productType: transaction.productType,
          productId: transaction.productId,
        },
      });
    } catch (notificationError) {
      this.logger.error('Payment customer email notification failed', notificationError as Error, this.context);
    }
  }

  private async recordEvent(input: {
    provider: PaymentProviderCode;
    reference?: string;
    eventType: string;
    status?: PaymentStatusCode;
    payload?: unknown;
    headers?: unknown;
  }): Promise<void> {
    try {
      await this.paymentRepository.recordEvent(input);
    } catch (error) {
      this.logger.error('Payment event audit log failed', error as Error, this.context);
    }
  }

  private maskPaymentPayload(payload: NormalizedPaymentPayload): Record<string, unknown> {
    return {
      ...payload,
      customerEmail: payload.customerEmail,
      customerPhone: payload.customerPhone ? 'provided' : undefined,
    };
  }

  private errorToPayload(error: unknown): Record<string, unknown> {
    const anyError = error as any;

    return {
      name: anyError?.name,
      message: anyError?.message || String(error),
      status: anyError?.status,
      response: anyError?.response,
    };
  }

  private providerMessage(providerRaw: unknown): string | undefined {
    const raw = providerRaw as any;

    return raw?.message || raw?.data?.message || raw?.response?.message || raw?.response?.data?.message;
  }

  private safeHeaderSummary(headers: PaymentWebhookRequest['headers']): Record<string, unknown> {
    return {
      'user-agent': headers['user-agent'],
      'x-squad-encrypted-body': headers['x-squad-encrypted-body'] ? 'present' : undefined,
      'content-type': headers['content-type'],
    };
  }
}
