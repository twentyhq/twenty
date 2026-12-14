import { type RoutePayload } from 'twenty-sdk/define';

export type AlloWebhookDelivery = RoutePayload<unknown> & {
  receivedAt: number;
};
