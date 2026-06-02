import { NormalizedPaymentPayload, PaymentProviderCode, PaymentStatusCode, PaymentTransactionRecord } from '@/modules/payment/domain';

/**
 * Input required to create a pending payment record in the application's
 * persistent storage. Extends the normalized payload with provider metadata.
 */
export interface CreatePaymentRecordInput extends NormalizedPaymentPayload {
  provider: PaymentProviderCode;
  reference: string;
}

/**
 * Event record information to persist provider events or internal status changes.
 */
export interface RecordPaymentEventInput {
  provider: PaymentProviderCode;
  reference?: string;
  eventType: string;
  status?: PaymentStatusCode;
  payload?: unknown;
  headers?: unknown;
}

/**
 * Outbound port defining persistence operations for payment transactions and
 * payment-related events. Implementations should map these operations to the
 * chosen database or storage mechanism.
 */
export abstract class PaymentRepositoryOutboundPortService {
  /**
   * Create a new pending payment record before initiating with provider.
   */
  abstract createPending(input: CreatePaymentRecordInput): Promise<PaymentTransactionRecord>;

  /**
   * Mark a payment record as initiated, storing checkout URL and raw provider data.
   */
  abstract markInitiated(id: string, checkoutUrl: string | undefined, providerRaw: unknown): Promise<PaymentTransactionRecord>;

  /**
   * Find a payment by provider or system reference.
   */
  abstract findByReference(reference: string): Promise<PaymentTransactionRecord | null>;

  /**
   * Update payment status using the provider reference and optionally store raw data.
   */
  abstract updateStatusByReference(reference: string, status: PaymentStatusCode, providerRaw?: unknown): Promise<PaymentTransactionRecord>;

  /**
   * Persist an event related to a payment (webhook, status change, etc.).
   */
  abstract recordEvent(input: RecordPaymentEventInput): Promise<void>;
}
