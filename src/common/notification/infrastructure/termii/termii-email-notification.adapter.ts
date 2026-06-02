import { Injectable } from '@nestjs/common';
import { LoggerPortService } from '@/common/logger';
import { RestClientPortService } from '@/common/rest/ports';
import { EmailNotificationMessage, NotificationResult } from '@/common/notification/domain';
import { EmailNotificationProviderOutboundPortService } from '@/common/notification/application/ports/outbound';

@Injectable()
export class TermiiEmailNotificationAdapter implements EmailNotificationProviderOutboundPortService {
  readonly provider = 'TERMII' as const;
  private readonly context = 'TermiiEmailNotificationAdapter';

  constructor(
    private readonly restClient: RestClientPortService,
    private readonly logger: LoggerPortService,
  ) {}

  async send(message: EmailNotificationMessage): Promise<NotificationResult> {
    const endpoint = process.env.TERMII_EMAIL_ENDPOINT?.trim();
    const apiKey = process.env.TERMII_API_KEY?.trim();

    if (!endpoint || !apiKey) {
      this.logger.warn('Termii email notification skipped because configuration is incomplete', this.context, {
        to: message.to,
        hasEndpoint: Boolean(endpoint),
        hasApiKey: Boolean(apiKey),
      });
      return { sent: false, provider: 'TERMII', skippedReason: 'TERMII_EMAIL_ENDPOINT or TERMII_API_KEY is not configured' };
    }

    const response = await this.restClient.post(
      endpoint,
      {
        api_key: apiKey,
        email: message.to,
        subject: message.subject,
        template_id: '8e9c8d77-2799-435a-b146-47db3406494f',
        variables: {
          first_name: 'Adebayo',
          post_title: 'Daily blog',
          post_excerpt: 'This is the daily blog post',
          post_url: '{{post_url}}',
          post_category: '',
          post_image: '',

          read_time: '{{read_time}}',
        },
        email_configuration_id: process.env.TERMII_EMAIL_CONFIGURATION_ID?.trim() || undefined,
        metadata: message.metadata || {},
      },
      { timeout: 20000, headers: { 'Content-Type': 'application/json' } },
    );

    this.logger.info('Termii email notification request completed', this.context, {
      to: message.to,
      subject: message.subject,
      statusCode: response.statusCode,
    });

    return { sent: response.statusCode >= 200 && response.statusCode < 300, provider: 'TERMII', providerResponse: response.data };
  }
}
