import { type AircallWebhookSetup } from 'src/logic-functions/types/aircall-webhook-setup.type';

export const getAircallConnectionClaimKey = ({
  connectedAccountId,
  setupId,
}: AircallWebhookSetup): string =>
  `aircall-connection:${connectedAccountId}:${setupId}`;
