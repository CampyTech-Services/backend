import { EmailNotificationMessage, NotificationResult } from '@/common/notification/domain';

export abstract class EmailNotificationOutboundPortService {
  abstract send(message: EmailNotificationMessage): Promise<NotificationResult>;
}
