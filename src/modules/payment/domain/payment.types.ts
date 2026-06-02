export type PaymentProviderCode = 'SQUAD';
export type PaymentStatusCode = 'PENDING' | 'INITIATED' | 'PAID' | 'FAILED' | 'CANCELLED';
export type PaymentProductType = 'CONSULTATION' | 'COURSE' | 'ADMISSION_REPORT' | 'MARKETPLACE' | 'FEATURED_OPPORTUNITY' | 'SPONSORSHIP' | 'OTHER';

export interface InitiatePaymentDto {
  provider?: PaymentProviderCode;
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

export interface NormalizedPaymentPayload extends Required<Omit<InitiatePaymentDto, 'provider' | 'productId' | 'description' | 'customerName' | 'customerPhone' | 'callbackUrl' | 'metadata'>> {
  productId?: string;
  description?: string;
  customerName?: string;
  customerPhone?: string;
  callbackUrl?: string;
  metadata: Record<string, unknown>;
}

export interface PaymentTransactionRecord {
  id: string;
  provider: PaymentProviderCode;
  status: PaymentStatusCode;
  reference: string;
  productType: PaymentProductType;
  productId?: string;
  title: string;
  description?: string;
  amount: number;
  currency: string;
  customerName?: string;
  customerEmail: string;
  customerPhone?: string;
  checkoutUrl?: string;
  providerRaw?: unknown;
  metadata?: unknown;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface PaymentInitiationResponse {
  id: string;
  reference: string;
  provider: PaymentProviderCode;
  status: PaymentStatusCode;
  checkoutUrl?: string;
  amount: number;
  currency: string;
}

export interface PaymentProviderInitiationRequest {
  reference: string;
  amount: number;
  currency: string;
  customerEmail: string;
  customerName?: string;
  callbackUrl?: string;
  metadata?: Record<string, unknown>;
}

export interface PaymentProviderInitiationResult {
  provider: PaymentProviderCode;
  status: PaymentStatusCode;
  checkoutUrl?: string;
  raw: unknown;
}

export interface PaymentProviderVerificationResult {
  provider: PaymentProviderCode;
  reference: string;
  status: PaymentStatusCode;
  raw: unknown;
  message?: string;
}

export interface PaymentWebhookRequest {
  provider: PaymentProviderCode;
  headers: Record<string, string | string[] | undefined>;
  body: unknown;
  rawBody?: string;
}

export interface ParsedPaymentWebhook {
  provider: PaymentProviderCode;
  eventType: string;
  reference: string;
  status: PaymentStatusCode;
  isValid: boolean;
  message?: string;
  raw: unknown;
}

export interface PaymentWebhookResponse {
  received: boolean;
  reference?: string;
  status?: PaymentStatusCode;
  eventType?: string;
  message?: string;
}
