export interface ChatNotificationMessage {
  title: string;
  text: string;
  severity?: 'info' | 'warning' | 'error' | 'success';
  details?: Record<string, unknown>;
}

export interface EmailNotificationMessage {
  to: string;
  subject: string;
  text: string;
  html?: string;
  metadata?: Record<string, unknown>;
}

export interface NotificationResult {
  sent: boolean;
  provider: string;
  providerResponse?: unknown;
  skippedReason?: string;
}
