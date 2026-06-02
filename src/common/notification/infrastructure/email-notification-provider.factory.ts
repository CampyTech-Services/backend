import { BadRequestException, Injectable } from '@nestjs/common';
import {
  EmailNotificationFactoryOutboundPortService,
  EmailNotificationProviderCode,
  EmailNotificationProviderOutboundPortService,
} from '@/common/notification/application/ports/outbound';
import { TermiiEmailNotificationAdapter } from './termii/termii-email-notification.adapter';

@Injectable()
export class EmailNotificationProviderFactoryAdapter implements EmailNotificationFactoryOutboundPortService {
  private readonly providers: Record<EmailNotificationProviderCode, EmailNotificationProviderOutboundPortService>;

  constructor(termiiProvider: TermiiEmailNotificationAdapter) {
    this.providers = {
      TERMII: termiiProvider,
    };
  }

  resolve(provider?: EmailNotificationProviderCode): EmailNotificationProviderOutboundPortService {
    const providerCode = (provider || process.env.EMAIL_PROVIDER || 'TERMII').toUpperCase() as EmailNotificationProviderCode;
    const resolvedProvider = this.providers[providerCode];

    if (!resolvedProvider) {
      throw new BadRequestException(`Email provider "${providerCode}" is not supported`);
    }

    return resolvedProvider;
  }
}
