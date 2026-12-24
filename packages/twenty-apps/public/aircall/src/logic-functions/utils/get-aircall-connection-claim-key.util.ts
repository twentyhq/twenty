import { type AircallWebhookSetup } from 'src/logic-functions/types/aircall-webhook-setup.type';

export const getAircallConnectionClaimKey = ({
  connectedAccountId,
  setupId,
}: Pick<AircallWebhookSetup, 'connectedAccountId' | 'setupId'>): string =>
  `aircall-connection:${connectedAccountId}:${setupId}`;
