import { BadRequestException, Injectable } from '@nestjs/common';
import { PaymentProviderFactoryOutboundPortService, PaymentProviderOutboundPortService } from '@/modules/payment/application/ports/outbound';
import { PaymentProviderCode } from '@/modules/payment/domain';
import { SquadPaymentProviderAdapter } from './squad/squad-payment-provider.adapter';

@Injectable()
export class PaymentProviderFactoryAdapter implements PaymentProviderFactoryOutboundPortService {
  private readonly providers: Record<PaymentProviderCode, PaymentProviderOutboundPortService>;

  constructor(squadProvider: SquadPaymentProviderAdapter) {
    this.providers = {
      SQUAD: squadProvider,
    };
  }

  resolve(provider?: PaymentProviderCode): PaymentProviderOutboundPortService {
    const providerCode = (provider || process.env.PAYMENT_PROVIDER || 'SQUAD').toUpperCase() as PaymentProviderCode;
    const resolvedProvider = this.providers[providerCode];

    if (!resolvedProvider) {
      throw new BadRequestException(`Payment provider "${providerCode}" is not supported`);
    }

    return resolvedProvider;
  }
}
