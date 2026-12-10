import { type AlloApiClient } from 'src/logic-functions/types/allo-api-client.type';
import { type AlloWebhook } from 'src/logic-functions/types/allo-webhook.type';
import { getAlloWebhookConnectionId } from 'src/logic-functions/utils/get-allo-webhook-connection-id.util';

// Allo's listing also finds webhooks created by a run that failed before storing them
export const listAlloWebhooksForConnection = async ({
  alloApiClient,
  connectedAccountId,
}: {
  alloApiClient: Pick<AlloApiClient, 'listWebhooks'>;
  connectedAccountId: string;
}): Promise<AlloWebhook[]> =>
  (await alloApiClient.listWebhooks()).filter(
    (webhook) => getAlloWebhookConnectionId(webhook.url) === connectedAccountId,
  );
