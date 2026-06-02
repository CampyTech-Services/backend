import { ChatNotificationMessage, NotificationResult } from '@/common/notification/domain';

export abstract class ChatNotificationOutboundPortService {
  abstract send(message: ChatNotificationMessage): Promise<NotificationResult>;
}
