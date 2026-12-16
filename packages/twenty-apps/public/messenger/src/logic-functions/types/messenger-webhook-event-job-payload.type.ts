import { type UnipileWebhookEvent } from 'src/unipile/types/unipile-webhook-event.type';

export type MessengerWebhookEventJobPayload = UnipileWebhookEvent & {
  rateLimitRetryCount?: number;
  messageReadRetryCount?: number;
};
