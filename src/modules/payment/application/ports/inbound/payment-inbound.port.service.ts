import { InitiatePaymentDto, PaymentInitiationResponse, PaymentProviderCode, PaymentWebhookRequest, PaymentWebhookResponse } from '@/modules/payment/domain';

/**
 * Inbound port for payment-related use-cases.
 *
 * Implementations of this abstract service provide the application-level
 * operations that controllers or other adapters call to perform payment
 * workflows (starting payments, verifying them, checking status, and
 * handling provider webhooks).
 */
export abstract class PaymentInboundPortService {
  /**
   * Initiates a payment using the provided payload.
   *
   * Expected to contact a payment provider (or delegate to a provider port),
   * returning a `PaymentInitiationResponse` which typically includes a
   * provider reference, status, and any redirect/next-step information.
   */
  abstract initiatePayment(payload: InitiatePaymentDto): Promise<PaymentInitiationResponse>;

  /**
   * Verifies a payment given a provider or internal `reference`.
   *
   * Should return the authoritative `PaymentInitiationResponse` after
   * confirming the transaction with the payment provider or internal records.
   */
  abstract verifyPayment(reference: string): Promise<PaymentInitiationResponse>;

  /**
   * Retrieves the latest payment status for the given `reference`.
   *
   * This is intended to provide a quick status check (pending/settled/failed)
   * without performing a full verification flow.
   */
  abstract getPaymentStatus(reference: string): Promise<PaymentInitiationResponse>;

  /**
   * Handles an incoming webhook payload from a payment provider.
   *
   * `provider` indicates which provider sent the webhook. `payload` is the
   * provider-specific webhook body (excluding the provider field). Implementers
   * should validate, process, and map the webhook to a `PaymentWebhookResponse`.
   */
  abstract handlePaymentWebhook(provider: PaymentProviderCode, payload: Omit<PaymentWebhookRequest, 'provider'>): Promise<PaymentWebhookResponse>;
}
