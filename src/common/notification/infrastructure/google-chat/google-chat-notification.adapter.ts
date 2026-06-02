import { Injectable } from '@nestjs/common';
import { LoggerPortService } from '@/common/logger';
import { RestClientPortService } from '@/common/rest/ports';
import { ChatNotificationMessage, NotificationResult } from '@/common/notification/domain';
import { ChatNotificationOutboundPortService } from '@/common/notification/application/ports/outbound';

@Injectable()
export class GoogleChatNotificationAdapter implements ChatNotificationOutboundPortService {
  private readonly context = 'GoogleChatNotificationAdapter';

  constructor(
    private readonly restClient: RestClientPortService,
    private readonly logger: LoggerPortService,
  ) {}

  async send(message: ChatNotificationMessage): Promise<NotificationResult> {
    const webhookUrl = process.env.GOOGLE_CHAT_WEBHOOK_URL?.trim();

    if (!webhookUrl) {
      this.logger.warn('Google Chat webhook URL is not configured; notification skipped', this.context, {
        title: message.title,
      });
      return { sent: false, provider: 'GOOGLE_CHAT', skippedReason: 'GOOGLE_CHAT_WEBHOOK_URL is not configured' };
    }

    const response = await this.restClient.post(webhookUrl, { text: this.buildText(message) }, { timeout: 15000 });

    this.logger.info('Google Chat notification sent', this.context, {
      title: message.title,
      statusCode: response.statusCode,
    });

    return { sent: response.statusCode >= 200 && response.statusCode < 300, provider: 'GOOGLE_CHAT', providerResponse: response.data };
  }

  private buildText(message: ChatNotificationMessage): string {
    const details = Object.entries(message.details || {})
      .filter(([, value]) => value !== undefined && value !== null && value !== '')
      .map(([key, value]) => `* ${key}: ${typeof value === 'object' ? JSON.stringify(value) : String(value)}`)
      .join('\n');

    return [`[${(message.severity || 'info').toUpperCase()}] ${message.title}`, message.text, details].filter(Boolean).join('\n\n');
  }
}
