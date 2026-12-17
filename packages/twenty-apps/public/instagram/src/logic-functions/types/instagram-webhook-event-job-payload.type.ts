import { type UnipileWebhookEvent } from 'src/unipile/types/unipile-webhook-event.type';

export type InstagramWebhookEventJobPayload = UnipileWebhookEvent & {
  rateLimitRetryCount?: number;
  messageReadRetryCount?: number;
};
