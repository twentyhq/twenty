import { ALLO_WEBHOOK_CONNECTION_QUERY_PARAMETER } from 'src/constants/allo-webhook-connection-query-parameter.constant';
import { getAlloWebhookRouteUrlOrThrow } from 'src/logic-functions/utils/get-allo-webhook-route-url.util';

export const getAlloWebhookUrlOrThrow = (connectedAccountId: string): URL => {
  const webhookUrl = getAlloWebhookRouteUrlOrThrow();

  webhookUrl.searchParams.set(
    ALLO_WEBHOOK_CONNECTION_QUERY_PARAMETER,
    connectedAccountId,
  );

  return webhookUrl;
};
