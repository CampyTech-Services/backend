import { PaymentProviderCode } from '@/modules/payment/domain';
import { PaymentProviderOutboundPortService } from './payment-provider-outbound-port.service';

export abstract class PaymentProviderFactoryOutboundPortService {
  abstract resolve(provider?: PaymentProviderCode): PaymentProviderOutboundPortService;
}
