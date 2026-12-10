import { ALLO_WEBHOOK_CONNECTION_QUERY_PARAMETER } from 'src/constants/allo-webhook-connection-query-parameter.constant';

export const getAlloWebhookConnectionId = (
  webhookUrl: string,
): string | null => {
  try {
    return new URL(webhookUrl).searchParams.get(
      ALLO_WEBHOOK_CONNECTION_QUERY_PARAMETER,
    );
  } catch {
    return null;
  }
};
