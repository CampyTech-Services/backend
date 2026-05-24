import { BadRequestException, Injectable, ServiceUnavailableException } from '@nestjs/common';
import axios from 'axios';
import { randomUUID } from 'crypto';
import { Prisma } from 'prisma/generated/prisma/client.js';
import { PrismaService } from 'prisma/prisma.service';
import { StudentPlatformService } from '@/modules/student-platform/application/services/student-platform.service';
import { LoggerService } from '@/common/logger/services/logger.service';
import { PaymentInboundPortService } from '../ports/inbound/payment-inbound.port.service';

export type PaymentProductType = 'CONSULTATION' | 'COURSE' | 'ADMISSION_REPORT' | 'MARKETPLACE' | 'FEATURED_OPPORTUNITY' | 'SPONSORSHIP' | 'OTHER';

export interface InitiateSquadPaymentDto {
  productType: PaymentProductType;
  productId?: string;
  title: string;
  description?: string;
  amount: number;
  currency?: string;
  customerName?: string;
  customerEmail: string;
  customerPhone?: string;
  callbackUrl?: string;
  metadata?: Record<string, unknown>;
}

export interface PaymentInitiationResponse {
  id: string;
  reference: string;
  status: string;
  checkoutUrl?: string;
  amount: number;
  currency: string;
}

@Injectable()
export class PaymentService {
  private readonly CONTEXT = 'PaymentService';

  constructor(
    private readonly prisma: PrismaService,
    private readonly studentPlatformService: StudentPlatformService,
    private readonly logger: LoggerService,
  ) {
    this.logger.setContext(this.CONTEXT);
  }

  async initiateSquadPayment(dto: InitiateSquadPaymentDto): Promise<PaymentInitiationResponse> {
    try {
      this.logger.info('Payment initiation started', this.CONTEXT, {
        productType: dto.productType,
        productId: dto.productId,
        amount: dto.amount,
        currency: dto.currency,
        customerEmail: dto.customerEmail,
      });

      const payload = this.normalizePaymentPayload(dto);
      this.logger.debug('Payload normalized successfully', this.CONTEXT, { productType: payload.productType });

      await this.assertProductIsOpen(payload.productType);
      this.logger.debug('Product verified as open', this.CONTEXT, { productType: payload.productType });

      const reference = this.createReference(payload.productType);
      this.logger.debug('Payment reference created', this.CONTEXT, { reference });

      this.logger.info('Creating payment transaction in database', this.CONTEXT, {
        reference,
        productType: payload.productType,
        amount: payload.amount,
      });

      const transaction = await this.prisma.paymentTransaction.create({
        data: {
          provider: 'SQUAD',
          status: 'PENDING',
          reference,
          productType: payload.productType,
          productId: payload.productId,
          title: payload.title,
          description: payload.description,
          amount: payload.amount,
          currency: payload.currency,
          customerName: payload.customerName,
          customerEmail: payload.customerEmail,
          customerPhone: payload.customerPhone,
          metadata: payload.metadata as Prisma.InputJsonValue,
        },
      });

      this.logger.info('Payment transaction created in database', this.CONTEXT, {
        transactionId: transaction.id,
        reference,
        status: transaction.status,
      });

      const squadSecretKey = process.env.SQUAD_SECRET_KEY?.trim();

      if (!squadSecretKey) {
        this.logger.error('Squad secret key not configured', undefined, this.CONTEXT);
        throw new ServiceUnavailableException('Squad payments are not configured. Add SQUAD_SECRET_KEY on the backend.');
      }

      const baseUrl = (process.env.SQUAD_BASE_URL || 'https://sandbox-api-d.squadco.com').replace(/\/$/, '');
      const callbackUrl = payload.callbackUrl || process.env.SQUAD_CALLBACK_URL || process.env.FRONTEND_URL || 'https://campytech.com/services';

      this.logger.info('Calling Squad API to initiate payment', this.CONTEXT, {
        reference,
        baseUrl,
        amount: Math.round(payload.amount * 100),
        currency: payload.currency,
      });

      const squadResponse = await axios.post(
        `${baseUrl}/transaction/initiate`,
        {
          amount: Math.round(payload.amount * 100),
          email: payload.customerEmail,
          currency: payload.currency,
          initiate_type: 'inline',
          transaction_ref: reference,
          callback_url: callbackUrl,
          customer_name: payload.customerName,
          metadata: payload.metadata,
        },
        {
          headers: {
            Authorization: `Bearer ${squadSecretKey}`,
            'Content-Type': 'application/json',
          },
          timeout: 20000,
        },
      );

      this.logger.info('Squad API response received', this.CONTEXT, {
        reference,
        responseStatus: squadResponse.status,
        hasCheckoutUrl: !!this.extractCheckoutUrl(squadResponse.data),
      });

      const checkoutUrl = this.extractCheckoutUrl(squadResponse.data);
      this.logger.debug('Checkout URL extracted', this.CONTEXT, { reference, hasUrl: !!checkoutUrl });

      this.logger.info('Updating transaction with checkout URL', this.CONTEXT, {
        transactionId: transaction.id,
        reference,
      });

      const updatedTransaction = await this.prisma.paymentTransaction.update({
        where: { id: transaction.id },
        data: {
          status: 'INITIATED',
          checkoutUrl,
          providerRaw: squadResponse.data as Prisma.InputJsonValue,
        },
      });

      this.logger.info('Payment initiation completed successfully', this.CONTEXT, {
        transactionId: updatedTransaction.id,
        reference,
        status: updatedTransaction.status,
      });

      return this.toInitiationResponse(updatedTransaction);
    } catch (error) {
      console.log(error);
      this.logger.error('Payment initiation failed', error as Error, this.CONTEXT);
      throw error;
    }
  }

  async verifySquadPayment(reference: string): Promise<PaymentInitiationResponse> {
    try {
      this.logger.info('Payment verification started', this.CONTEXT, { reference });

      const normalizedReference = reference?.trim();

      if (!normalizedReference) {
        this.logger.warn('Payment verification failed: empty reference', this.CONTEXT);
        throw new BadRequestException('reference is required');
      }

      this.logger.debug('Reference normalized', this.CONTEXT, { reference: normalizedReference });

      const squadSecretKey = process.env.SQUAD_SECRET_KEY?.trim();

      if (!squadSecretKey) {
        this.logger.error('Squad secret key not configured', undefined, this.CONTEXT);
        throw new ServiceUnavailableException('Squad payments are not configured. Add SQUAD_SECRET_KEY on the backend.');
      }

      const baseUrl = (process.env.SQUAD_BASE_URL || 'https://api-d.squadco.com').replace(/\/$/, '');

      this.logger.info('Calling Squad API to verify payment', this.CONTEXT, {
        reference: normalizedReference,
        baseUrl,
      });

      const squadResponse = await axios.get(`${baseUrl}/transaction/verify/${encodeURIComponent(normalizedReference)}`, {
        headers: {
          Authorization: `Bearer ${squadSecretKey}`,
        },
        timeout: 20000,
      });

      this.logger.info('Squad verification response received', this.CONTEXT, {
        reference: normalizedReference,
        responseStatus: squadResponse.status,
      });

      const transactionStatus = String(squadResponse.data?.data?.transaction_status || squadResponse.data?.data?.status || '').toLowerCase();
      this.logger.debug('Transaction status extracted from Squad response', this.CONTEXT, {
        reference: normalizedReference,
        squadStatus: transactionStatus,
      });

      const nextStatus = transactionStatus === 'success' || transactionStatus === 'successful' ? 'PAID' : transactionStatus === 'failed' ? 'FAILED' : 'INITIATED';
      this.logger.debug('Determined next status', this.CONTEXT, {
        reference: normalizedReference,
        nextStatus,
      });

      this.logger.info('Updating transaction in database with verification result', this.CONTEXT, {
        reference: normalizedReference,
        newStatus: nextStatus,
      });

      const transaction = await this.prisma.paymentTransaction.update({
        where: { reference: normalizedReference },
        data: {
          status: nextStatus,
          providerRaw: squadResponse.data as Prisma.InputJsonValue,
        },
      });

      this.logger.info('Payment verification completed successfully', this.CONTEXT, {
        transactionId: transaction.id,
        reference: normalizedReference,
        finalStatus: transaction.status,
      });

      return this.toInitiationResponse(transaction);
    } catch (error) {
      this.logger.error('Payment verification failed', error as Error, this.CONTEXT);
      throw error;
    }
  }

  private normalizePaymentPayload(
    dto: InitiateSquadPaymentDto,
  ): Required<Omit<InitiateSquadPaymentDto, 'productId' | 'description' | 'customerName' | 'customerPhone' | 'callbackUrl' | 'metadata'>> &
    Pick<InitiateSquadPaymentDto, 'productId' | 'description' | 'customerName' | 'customerPhone' | 'callbackUrl' | 'metadata'> {
    this.logger.debug('Normalizing payment payload', this.CONTEXT, { productType: dto.productType });

    const amount = Number(dto.amount);
    const customerEmail = dto.customerEmail?.trim().toLowerCase();
    const title = dto.title?.trim();
    const productType = dto.productType;

    if (!productType) {
      this.logger.warn('Payload validation failed: productType is missing', this.CONTEXT);
      throw new BadRequestException('productType is required');
    }

    if (!title) {
      this.logger.warn('Payload validation failed: title is missing', this.CONTEXT, { productType });
      throw new BadRequestException('title is required');
    }

    if (!customerEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail)) {
      this.logger.warn('Payload validation failed: invalid email', this.CONTEXT, { productType, email: customerEmail });
      throw new BadRequestException('A valid customerEmail is required');
    }

    if (!Number.isFinite(amount) || amount < 100) {
      this.logger.warn('Payload validation failed: invalid amount', this.CONTEXT, { productType, amount });
      throw new BadRequestException('amount must be at least 100 NGN');
    }

    this.logger.debug('Payload normalized successfully', this.CONTEXT, {
      productType,
      amount,
      currency: (dto.currency?.trim().toUpperCase() || 'NGN').slice(0, 8),
    });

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

  private async assertProductIsOpen(productType: PaymentProductType): Promise<void> {
    this.logger.debug('Checking if product is open', this.CONTEXT, { productType });

    if (this.studentPlatformService.isStudentPlatformPaymentProduct(productType)) {
      this.logger.debug('Product is student platform payment product, verifying feature flag', this.CONTEXT, { productType });
      await this.studentPlatformService.assertFeatureEnabled();
      this.logger.debug('Student platform feature enabled', this.CONTEXT, { productType });
    }

    this.logger.debug('Product is open and available', this.CONTEXT, { productType });
  }

  private extractCheckoutUrl(data: any): string | undefined {
    return data?.data?.checkout_url || data?.data?.checkoutUrl || data?.checkout_url || data?.checkoutUrl || data?.data?.payment_url || data?.data?.paymentUrl;
  }

  private createReference(productType: PaymentProductType): string {
    return `campy_${productType.toLowerCase()}_${Date.now()}_${randomUUID().slice(0, 8)}`;
  }

  private toInitiationResponse(transaction: any): PaymentInitiationResponse {
    return {
      id: transaction.id,
      reference: transaction.reference,
      status: transaction.status,
      checkoutUrl: transaction.checkoutUrl ?? undefined,
      amount: Number(transaction.amount),
      currency: transaction.currency,
    };
  }
}
