import { isNonEmptyString } from '@sniptt/guards';
import { AppConnectionAuthFailedError } from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { type AlloApiClient } from 'src/logic-functions/types/allo-api-client.type';
import { type AlloConnectionHookPayload } from 'src/logic-functions/types/allo-connection-hook-payload.type';
import { type AlloWebhookRegistration } from 'src/logic-functions/types/allo-webhook-registration.type';
import { type GetConnection } from 'src/logic-functions/types/get-connection.type';
import { type KeyValueStore } from 'src/logic-functions/types/key-value-store.type';
import { deleteAlloWebhooksOrThrow } from 'src/logic-functions/utils/delete-allo-webhooks-or-throw.util';
import { getAlloRegistrationFailureKey } from 'src/logic-functions/utils/get-allo-registration-failure-key.util';
import { getAlloWebhookRegistrationKey } from 'src/logic-functions/utils/get-allo-webhook-registration-key.util';
import { isAlloUnauthorizedError } from 'src/logic-functions/utils/is-allo-unauthorized-error.util';
import { listAlloWebhooksForConnection } from 'src/logic-functions/utils/list-allo-webhooks-for-connection.util';
import { parseAlloWebhookRegistration } from 'src/logic-functions/utils/parse-allo-webhook-registration.util';
import { toErrorMessage } from 'src/logic-functions/utils/to-error-message.util';

const getUsableApiKeyOrNull = async ({
  getConnection,
  connectedAccountId,
}: {
  getConnection: GetConnection;
  connectedAccountId: string;
}): Promise<string | null> => {
  try {
    const { accessToken } = await getConnection(connectedAccountId);

    return isNonEmptyString(accessToken) ? accessToken : null;
  } catch (error) {
    if (error instanceof AppConnectionAuthFailedError) {
      return null;
    }

    throw error;
  }
};

const describeLeftWebhook = ({
  registration,
  connectedAccountId,
}: {
  registration: Pick<AlloWebhookRegistration, 'webhookId'> | null;
  connectedAccountId: string;
}): string =>
  isDefined(registration)
    ? `webhook ${registration.webhookId} of Allo connection ${connectedAccountId} is left in Allo`
    : `any webhook of Allo connection ${connectedAccountId} is left in Allo`;

// Twenty runs this once without retries, then clears the key and reruns it keyless on delete
export const alloDisconnectHandler = async ({
  payload,
  getConnection,
  createAlloApiClient,
  keyValueStore,
}: {
  payload: Pick<AlloConnectionHookPayload, 'connectedAccountId'>;
  getConnection: GetConnection;
  createAlloApiClient: (
    apiKey: string,
  ) => Pick<AlloApiClient, 'listWebhooks' | 'deleteWebhook'>;
  keyValueStore: Pick<KeyValueStore, 'get' | 'delete'>;
}): Promise<{ deletedWebhookCount: number }> => {
  const { connectedAccountId } = payload;
  const registrationKey = getAlloWebhookRegistrationKey(connectedAccountId);
  const registration = parseAlloWebhookRegistration(
    await keyValueStore.get(registrationKey),
  );

  await keyValueStore.delete(registrationKey);
  await keyValueStore.delete(getAlloRegistrationFailureKey(connectedAccountId));

  const apiKeyRead = await getUsableApiKeyOrNull({
    getConnection,
    connectedAccountId,
  }).then(
    (apiKey) => ({ isFailed: false, apiKey, error: null }),
    (error: unknown) => ({ isFailed: true, apiKey: null, error }),
  );

  if (apiKeyRead.isFailed && !isDefined(registration)) {
    return { deletedWebhookCount: 0 };
  }

  if (apiKeyRead.isFailed) {
    throw new Error(
      `Could not read the Allo connection, so ${describeLeftWebhook({ registration, connectedAccountId })}: ${toErrorMessage(apiKeyRead.error)}`,
    );
  }

  if (!isDefined(apiKeyRead.apiKey) && !isDefined(registration)) {
    return { deletedWebhookCount: 0 };
  }

  if (!isDefined(apiKeyRead.apiKey)) {
    console.warn(
      `[allo] ${describeLeftWebhook({ registration, connectedAccountId })}: the API key no longer works`,
    );

    return { deletedWebhookCount: 0 };
  }

  const alloApiClient = createAlloApiClient(apiKeyRead.apiKey);

  try {
    const webhookIds = (
      await listAlloWebhooksForConnection({ alloApiClient, connectedAccountId })
    ).map((webhook) => webhook.id);

    await deleteAlloWebhooksOrThrow({ alloApiClient, webhookIds });

    return { deletedWebhookCount: webhookIds.length };
  } catch (error) {
    if (isAlloUnauthorizedError(error)) {
      console.warn(
        `[allo] ${describeLeftWebhook({ registration, connectedAccountId })}: Allo refused the API key`,
      );

      return { deletedWebhookCount: 0 };
    }

    throw new Error(
      `Could not delete the webhook in Allo, so ${describeLeftWebhook({ registration, connectedAccountId })}: ${toErrorMessage(error)}`,
    );
  }
};
