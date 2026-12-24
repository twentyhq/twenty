import { AIRCALL_WEBHOOK_EVENTS } from 'src/constants/aircall-webhook-events.constant';
import { type AircallWebhook } from 'src/logic-functions/types/aircall-webhook.type';

export const isAircallWebhookDelivering = ({
  webhook,
  webhookUrl,
}: {
  webhook: Pick<AircallWebhook, 'isActive' | 'url' | 'events'>;
  webhookUrl: string;
}): boolean =>
  webhook.isActive &&
  webhook.url === webhookUrl &&
  AIRCALL_WEBHOOK_EVENTS.every((event) => webhook.events.includes(event));
