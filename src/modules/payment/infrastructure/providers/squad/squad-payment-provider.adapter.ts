import { BadRequestException, Injectable, ServiceUnavailableException } from '@nestjs/common';
import { createHmac, timingSafeEqual } from 'crypto';
import { LoggerPortService } from '@/common/logger';
import { RestClientPortService } from '@/common/rest/ports';
import { ParsedPaymentWebhook, PaymentProviderCode, PaymentProviderInitiationRequest, PaymentProviderInitiationResult, PaymentProviderVerificationResult, PaymentStatusCode, PaymentWebhookRequest } from '@/modules/payment/domain';
import { PaymentProviderOutboundPortService } from '@/modules/payment/application/ports/outbound';

@Injectable()
export class SquadPaymentProviderAdapter implements PaymentProviderOutboundPortService {
  readonly provider: PaymentProviderCode = 'SQUAD';
  private readonly context = 'SquadPaymentProviderAdapter';

  constructor(
    private readonly restClient: RestClientPortService,
    private readonly logger: LoggerPortService,
  ) {}

  async initiatePayment(payload: PaymentProviderInitiationRequest): Promise<PaymentProviderInitiationResult> {
    const secretKey = this.requireSecretKey();
    const baseUrl = this.baseUrl();

    this.logger.info('Initiating Squad payment', this.context, {
      reference: payload.reference,
      amount: payload.amount,
      currency: payload.currency,
    });

    const response = await this.restClient.post<any>(
      `${baseUrl}/transaction/initiate`,
      {
        amount: Math.round(payload.amount * 100),
        email: payload.customerEmail,
        currency: payload.currency,
        initiate_type: 'inline',
        transaction_ref: payload.reference,
        callback_url: payload.callbackUrl || process.env.SQUAD_CALLBACK_URL || process.env.FRONTEND_URL || 'https://campytech.com/payment',
        customer_name: payload.customerName,
        metadata: payload.metadata || {},
      },
      {
        timeout: 20000,
        headers: {
          Authorization: `Bearer ${secretKey}`,
          'Content-Type': 'application/json',
        },
      },
    );

    if (response.statusCode < 200 || response.statusCode >= 300) {
      throw new BadRequestException(`Squad payment initiation failed with status ${response.statusCode}`);
    }

    return {
      provider: this.provider,
      status: 'INITIATED',
      checkoutUrl: this.extractCheckoutUrl(response.data),
      raw: response.data,
    };
  }

  async verifyPayment(reference: string): Promise<PaymentProviderVerificationResult> {
    const secretKey = this.requireSecretKey();
    const baseUrl = this.baseUrl();

    this.logger.info('Verifying Squad payment', this.context, { reference });

    const response = await this.restClient.get<any>(`${baseUrl}/transaction/verify/${encodeURIComponent(reference)}`, {
      timeout: 20000,
      headers: {
        Authorization: `Bearer ${secretKey}`,
      },
    });

    const providerStatus = String(response.data?.data?.transaction_status || response.data?.data?.status || response.data?.transaction_status || '').toLowerCase();

    return {
      provider: this.provider,
      reference,
      status: this.mapProviderStatus(providerStatus),
      raw: response.data,
      message: response.data?.message,
    };
  }

  async parseWebhook(payload: PaymentWebhookRequest): Promise<ParsedPaymentWebhook> {
    const body: any = payload.body || {};
    const eventBody = body.Body || body.body || body.data || body;
    const reference = String(body.TransactionRef || body.transactionRef || eventBody.transaction_ref || eventBody.transaction_reference || eventBody.reference || '').trim();
    const eventType = String(body.Event || body.event || body.event_type || 'webhook').trim();
    const providerStatus = String(eventBody.transaction_status || eventBody.status || body.transaction_status || '').toLowerCase();
    const isValid = this.validateWebhookSignature(payload);

    return {
      provider: this.provider,
      eventType,
      reference,
      status: this.mapProviderStatus(providerStatus || eventType),
      isValid,
      message: eventBody.message || body.message,
      raw: body,
    };
  }

  private requireSecretKey(): string {
    const secretKey = process.env.SQUAD_SECRET_KEY?.trim();

    if (!secretKey) {
      throw new ServiceUnavailableException('Squad payments are not configured. Add SQUAD_SECRET_KEY on the backend.');
    }

    return secretKey;
  }

  private baseUrl(): string {
    return (process.env.SQUAD_BASE_URL || 'https://sandbox-api-d.squadco.com').replace(/\/$/, '');
  }

  private extractCheckoutUrl(data: any): string | undefined {
    return data?.data?.checkout_url || data?.data?.checkoutUrl || data?.data?.payment_url || data?.checkout_url || data?.checkoutUrl || data?.payment_url;
  }

  private mapProviderStatus(status: string): PaymentStatusCode {
    if (['success', 'successful', 'paid', 'charge_successful'].includes(status)) {
      return 'PAID';
    }

    if (['failed', 'failure', 'cancelled', 'canceled', 'abandoned'].includes(status)) {
      return status.includes('cancel') ? 'CANCELLED' : 'FAILED';
    }

    if (['pending', 'processing'].includes(status)) {
      return 'PENDING';
    }

    return 'INITIATED';
  }

  private validateWebhookSignature(payload: PaymentWebhookRequest): boolean {
    if (process.env.SQUAD_WEBHOOK_SKIP_SIGNATURE === 'true') {
      return true;
    }

    const signatureHeader = payload.headers['x-squad-encrypted-body'];
    const signature = Array.isArray(signatureHeader) ? signatureHeader[0] : signatureHeader;
    const secretKey = process.env.SQUAD_SECRET_KEY?.trim();

    if (!signature || !secretKey) {
      return false;
    }

    const rawPayload = payload.rawBody || JSON.stringify(payload.body || {});
    const expected = createHmac('sha512', secretKey).update(rawPayload).digest('hex').toUpperCase();
    const received = String(signature).toUpperCase();

    try {
      return timingSafeEqual(Buffer.from(expected), Buffer.from(received));
    } catch {
      return false;
    }
  }
}
