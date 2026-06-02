import { Global, Module } from '@nestjs/common';
import { ChatNotificationOutboundPortService, EmailNotificationFactoryOutboundPortService, EmailNotificationOutboundPortService } from './application/ports/outbound';
import { EmailNotificationService } from './application/services';
import { EmailNotificationProviderFactoryAdapter } from './infrastructure/email-notification-provider.factory';
import { GoogleChatNotificationAdapter } from './infrastructure/google-chat/google-chat-notification.adapter';
import { TermiiEmailNotificationAdapter } from './infrastructure/termii/termii-email-notification.adapter';

@Global()
@Module({
  providers: [
    GoogleChatNotificationAdapter,
    TermiiEmailNotificationAdapter,
    EmailNotificationProviderFactoryAdapter,
    EmailNotificationService,
    {
      provide: ChatNotificationOutboundPortService,
      useExisting: GoogleChatNotificationAdapter,
    },
    {
      provide: EmailNotificationOutboundPortService,
      useExisting: EmailNotificationService,
    },
    {
      provide: EmailNotificationFactoryOutboundPortService,
      useExisting: EmailNotificationProviderFactoryAdapter,
    },
  ],
  exports: [ChatNotificationOutboundPortService, EmailNotificationOutboundPortService, EmailNotificationFactoryOutboundPortService],
})
export class NotificationModule {}
