import { type AlloApiClient } from 'src/logic-functions/types/allo-api-client.type';
import { isAlloNotFoundError } from 'src/logic-functions/utils/is-allo-not-found-error.util';

export const deleteAlloWebhooksOrThrow = async ({
  alloApiClient,
  webhookIds,
}: {
  alloApiClient: Pick<AlloApiClient, 'deleteWebhook'>;
  webhookIds: string[];
}): Promise<void> => {
  for (const webhookId of webhookIds) {
    try {
      await alloApiClient.deleteWebhook(webhookId);
    } catch (error) {
      if (!isAlloNotFoundError(error)) {
        throw error;
      }
    }
  }
};
