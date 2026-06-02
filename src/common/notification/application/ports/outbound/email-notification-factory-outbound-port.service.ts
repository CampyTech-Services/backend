import { EmailNotificationProviderCode, EmailNotificationProviderOutboundPortService } from './email-notification-provider-outbound-port.service';

export abstract class EmailNotificationFactoryOutboundPortService {
  abstract resolve(provider?: EmailNotificationProviderCode): EmailNotificationProviderOutboundPortService;
}
