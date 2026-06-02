import { EmailNotificationMessage, NotificationResult } from '@/common/notification/domain';

export type EmailNotificationProviderCode = 'TERMII';

export abstract class EmailNotificationProviderOutboundPortService {
  abstract readonly provider: EmailNotificationProviderCode;
  abstract send(message: EmailNotificationMessage): Promise<NotificationResult>;
}
