import { PaymentProductType } from '@/modules/payment/domain';

/**
 * Outbound port used to assert whether a given product type is available for
 * purchase or access. Implementations enforce business policies (e.g., feature
 * flags, product availability windows) and throw or reject when access is denied.
 */
export abstract class ProductAccessPolicyOutboundPortService {
  /**
   * Ensure the provided `productType` is open/available for the current context.
   * Should throw an error when access is not allowed.
   */
  abstract assertProductIsOpen(productType: PaymentProductType): Promise<void>;
}
