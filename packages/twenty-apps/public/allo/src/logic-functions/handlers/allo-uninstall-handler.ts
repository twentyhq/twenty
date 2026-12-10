import { isNonEmptyString } from '@sniptt/guards';
import { type AppConnection } from 'twenty-sdk/logic-function';

import { type AlloApiClient } from 'src/logic-functions/types/allo-api-client.type';
import { type KeyValueStore } from 'src/logic-functions/types/key-value-store.type';
import { deleteAlloWebhooksOrThrow } from 'src/logic-functions/utils/delete-allo-webhooks-or-throw.util';
import { getAlloRegistrationFailureKey } from 'src/logic-functions/utils/get-allo-registration-failure-key.util';
import { getAlloWebhookRegistrationKey } from 'src/logic-functions/utils/get-allo-webhook-registration-key.util';
import { listAlloWebhooksForConnection } from 'src/logic-functions/utils/list-allo-webhooks-for-connection.util';
import { toErrorMessage } from 'src/logic-functions/utils/to-error-message.util';

type AlloApiClientFactory = (
  apiKey: string,
) => Pick<AlloApiClient, 'listWebhooks' | 'deleteWebhook'>;

type ConnectionCleanupResult =
  | { isFailed: false; deletedWebhookCount: number }
  | { isFailed: true; deletedWebhookCount: 0 };

const deleteConnectionWebhooksOrThrow = async ({
  connection,
  createAlloApiClient,
}: {
  connection: Pick<AppConnection, 'id' | 'accessToken'>;
  createAlloApiClient: AlloApiClientFactory;
}): Promise<number> => {
  if (!isNonEmptyString(connection.accessToken)) {
    return 0;
  }

  const alloApiClient = createAlloApiClient(connection.accessToken);
  const webhookIds = (
    await listAlloWebhooksForConnection({
      alloApiClient,
      connectedAccountId: connection.id,
    })
  ).map((webhook) => webhook.id);

  await deleteAlloWebhooksOrThrow({ alloApiClient, webhookIds });

  return webhookIds.length;
};

const cleanUpConnection = async ({
  connection,
  createAlloApiClient,
  keyValueStore,
}: {
  connection: Pick<AppConnection, 'id' | 'accessToken'>;
  createAlloApiClient: AlloApiClientFactory;
  keyValueStore: Pick<KeyValueStore, 'delete'>;
}): Promise<ConnectionCleanupResult> => {
  try {
    await keyValueStore.delete(getAlloWebhookRegistrationKey(connection.id));
    await keyValueStore.delete(getAlloRegistrationFailureKey(connection.id));

    return {
      isFailed: false,
      deletedWebhookCount: await deleteConnectionWebhooksOrThrow({
        connection,
        createAlloApiClient,
      }),
    };
  } catch (error) {
    console.error(
      `[allo] could not clean up connection ${connection.id}: ${toErrorMessage(error)}`,
    );

    return { isFailed: true, deletedWebhookCount: 0 };
  }
};

// Twenty drops the connections with the app, so this is the last run that can reach Allo
export const alloUninstallHandler = async ({
  listConnections,
  createAlloApiClient,
  keyValueStore,
}: {
  listConnections: () => Promise<Pick<AppConnection, 'id' | 'accessToken'>[]>;
  createAlloApiClient: AlloApiClientFactory;
  keyValueStore: Pick<KeyValueStore, 'delete'>;
}): Promise<{ deletedWebhookCount: number; failedConnectionCount: number }> => {
  const cleanupResults: ConnectionCleanupResult[] = [];

  for (const connection of await listConnections()) {
    cleanupResults.push(
      await cleanUpConnection({
        connection,
        createAlloApiClient,
        keyValueStore,
      }),
    );
  }

  return {
    deletedWebhookCount: cleanupResults.reduce(
      (total, result) => total + result.deletedWebhookCount,
      0,
    ),
    failedConnectionCount: cleanupResults.filter((result) => result.isFailed)
      .length,
  };
};
