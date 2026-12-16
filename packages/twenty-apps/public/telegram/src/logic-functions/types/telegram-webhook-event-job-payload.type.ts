import { type UnipileWebhookEvent } from 'src/unipile/types/unipile-webhook-event.type';

export type TelegramWebhookEventJobPayload = UnipileWebhookEvent & {
  rateLimitRetryCount?: number;
  messageReadRetryCount?: number;
};
