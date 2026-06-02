import { Injectable } from '@nestjs/common';
import { LoggerPortService } from '@/common/logger';
import { EmailNotificationMessage, NotificationResult } from '@/common/notification/domain';
import { EmailNotificationFactoryOutboundPortService, EmailNotificationOutboundPortService } from '../ports/outbound';

@Injectable()
export class EmailNotificationService implements EmailNotificationOutboundPortService {
  private readonly context = 'EmailNotificationService';

  constructor(
    private readonly providerFactory: EmailNotificationFactoryOutboundPortService,
    private readonly logger: LoggerPortService,
  ) {}

  async send(message: EmailNotificationMessage): Promise<NotificationResult> {
    const provider = this.providerFactory.resolve();

    this.logger.info('Sending email notification through provider factory', this.context, {
      provider: provider.provider,
      to: message.to,
      subject: message.subject,
    });

    return provider.send(message);
  }
}
