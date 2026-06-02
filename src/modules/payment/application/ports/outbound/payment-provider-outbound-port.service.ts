import { ParsedPaymentWebhook, PaymentProviderCode, PaymentProviderInitiationRequest, PaymentProviderInitiationResult, PaymentProviderVerificationResult, PaymentWebhookRequest } from '@/modules/payment/domain';

/**
 * Outbound port representing a single payment provider integration.
 *
 * Implementations wrap communication with a specific provider (e.g., Stripe,
 * Paystack) and expose initiation, verification and webhook parsing logic in a
 * provider-agnostic shape for the application.
 */
export abstract class PaymentProviderOutboundPortService {
  /**
   * Identifier for the payment provider implementation.
   */
  abstract readonly provider: PaymentProviderCode;

  /**
   * Initiate a payment at the provider using normalized request data.
   */
  abstract initiatePayment(payload: PaymentProviderInitiationRequest): Promise<PaymentProviderInitiationResult>;

  /**
   * Verify a payment using the provider-specific reference.
   */
  abstract verifyPayment(reference: string): Promise<PaymentProviderVerificationResult>;

  /**
   * Parse an incoming provider webhook into a normalized `ParsedPaymentWebhook`.
   */
  abstract parseWebhook(payload: PaymentWebhookRequest): Promise<ParsedPaymentWebhook>;
}
