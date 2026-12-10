import { isNonEmptyString } from '@sniptt/guards';
import { AppConnectionAuthFailedError } from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { ALLO_WEBHOOK_TOPICS } from 'src/constants/allo-webhook-topics.constant';
import { type AlloApiClient } from 'src/logic-functions/types/allo-api-client.type';
import { type AlloConnectionHookPayload } from 'src/logic-functions/types/allo-connection-hook-payload.type';
import { type AlloWebhook } from 'src/logic-functions/types/allo-webhook.type';
import { type AlloWebhookRegistration } from 'src/logic-functions/types/allo-webhook-registration.type';
import { type GetConnection } from 'src/logic-functions/types/get-connection.type';
import { type KeyValueStore } from 'src/logic-functions/types/key-value-store.type';
import { buildRetryableAlloError } from 'src/logic-functions/utils/build-retryable-allo-error.util';
import { deleteAlloWebhooksOrThrow } from 'src/logic-functions/utils/delete-allo-webhooks-or-throw.util';
import { getAlloRegistrationFailureKey } from 'src/logic-functions/utils/get-allo-registration-failure-key.util';
import { getAlloWebhookRegistrationKey } from 'src/logic-functions/utils/get-allo-webhook-registration-key.util';
import { getAlloWebhookUrlOrThrow } from 'src/logic-functions/utils/get-allo-webhook-url-or-throw.util';
import { isAlloNotFoundError } from 'src/logic-functions/utils/is-allo-not-found-error.util';
import { isTransientAlloError } from 'src/logic-functions/utils/is-transient-allo-error.util';
import { listAlloWebhooksForConnection } from 'src/logic-functions/utils/list-allo-webhooks-for-connection.util';
import { parseAlloWebhookRegistration } from 'src/logic-functions/utils/parse-allo-webhook-registration.util';
import { toErrorMessage } from 'src/logic-functions/utils/to-error-message.util';

const rethrowTransientAlloErrorAsRetryable =
  (operation: string) =>
  (error: unknown): never => {
    throw isTransientAlloError(error)
      ? buildRetryableAlloError({ operation, error })
      : error;
  };

const rethrowAsRetryable =
  (operation: string) =>
  (error: unknown): never => {
    throw buildRetryableAlloError({ operation, error });
  };

const readSigningSecretOrNull = ({
  alloApiClient,
  webhookId,
}: {
  alloApiClient: Pick<AlloApiClient, 'getWebhookSigningSecret'>;
  webhookId: string;
}): Promise<string | null> =>
  alloApiClient.getWebhookSigningSecret(webhookId).catch((error: unknown) => {
    if (isAlloNotFoundError(error)) {
      return null;
    }

    return rethrowTransientAlloErrorAsRetryable('reading the webhook secret')(
      error,
    );
  });

const adoptOrCreateWebhook = async ({
  alloApiClient,
  reusableWebhook,
  webhookUrl,
}: {
  alloApiClient: Pick<
    AlloApiClient,
    'getWebhookSigningSecret' | 'createWebhook'
  >;
  reusableWebhook: Pick<AlloWebhook, 'id'> | undefined;
  webhookUrl: string;
}): Promise<AlloWebhookRegistration> => {
  const adoptedSigningSecret = isDefined(reusableWebhook)
    ? await readSigningSecretOrNull({
        alloApiClient,
        webhookId: reusableWebhook.id,
      })
    : null;

  if (isDefined(reusableWebhook) && isDefined(adoptedSigningSecret)) {
    return {
      webhookId: reusableWebhook.id,
      signingSecret: adoptedSigningSecret,
    };
  }

  const { id, signingSecret } = await alloApiClient
    .createWebhook({ url: webhookUrl, topics: ALLO_WEBHOOK_TOPICS })
    .catch(rethrowTransientAlloErrorAsRetryable('creating the webhook'));

  return { webhookId: id, signingSecret };
};

// Twenty runs the disconnect hook once, so nothing else would remove what this run registered
const undoRegistrationIfDisconnectedOrThrow = async ({
  connectedAccountId,
  getConnection,
  alloApiClient,
  keyValueStore,
  registrationKey,
  webhookId,
}: {
  connectedAccountId: string;
  getConnection: GetConnection;
  alloApiClient: Pick<AlloApiClient, 'deleteWebhook'>;
  keyValueStore: Pick<KeyValueStore, 'delete'>;
  registrationKey: string;
  webhookId: string;
}): Promise<void> => {
  const readFailure = await getConnection(connectedAccountId).then(
    ({ accessToken }) =>
      isNonEmptyString(accessToken)
        ? null
        : new Error(`Allo connection ${connectedAccountId} has no API key`),
    (error: unknown) => error,
  );

  if (!isDefined(readFailure)) {
    return;
  }

  await keyValueStore.delete(registrationKey).catch((error: unknown) => {
    console.warn(
      `[allo] Could not remove the stored registration of Allo connection ${connectedAccountId} after its connection could not be confirmed: ${toErrorMessage(error)}`,
    );
  });
  await alloApiClient.deleteWebhook(webhookId).catch((error: unknown) => {
    console.warn(
      `[allo] Could not delete webhook ${webhookId} of Allo connection ${connectedAccountId} after its connection could not be confirmed: ${toErrorMessage(error)}`,
    );
  });

  throw buildRetryableAlloError({
    operation: 'confirming the connection after registering its webhook',
    error: readFailure,
  });
};

// Twenty retries this hook only on RetryableLogicFunctionError
export const alloRegisterConnectionHandler = async ({
  payload,
  functionsUrl,
  apiUrl,
  getConnection,
  createAlloApiClient,
  keyValueStore,
}: {
  payload: Pick<AlloConnectionHookPayload, 'connectedAccountId'>;
  functionsUrl: string | undefined;
  apiUrl: string | undefined;
  getConnection: GetConnection;
  createAlloApiClient: (apiKey: string) => AlloApiClient;
  keyValueStore: KeyValueStore;
}): Promise<{ webhookId: string }> => {
  const { connectedAccountId } = payload;

  if (!isNonEmptyString(connectedAccountId)) {
    throw new Error(
      'Allo connection registration requires a connectedAccountId',
    );
  }

  const webhookUrl = getAlloWebhookUrlOrThrow({
    functionsUrl,
    apiUrl,
    connectedAccountId,
  });
  const { accessToken } = await getConnection(connectedAccountId).catch(
    (error: unknown) => {
      throw error instanceof AppConnectionAuthFailedError
        ? error
        : buildRetryableAlloError({
            operation: 'reading the connection',
            error,
          });
    },
  );

  if (!isNonEmptyString(accessToken)) {
    throw new Error(`Allo connection ${connectedAccountId} has no API key`);
  }

  const alloApiClient = createAlloApiClient(accessToken);
  const registrationKey = getAlloWebhookRegistrationKey(connectedAccountId);
  const storedRegistration = parseAlloWebhookRegistration(
    await keyValueStore
      .get(registrationKey)
      .catch(rethrowAsRetryable('reading the stored registration')),
  );
  const connectionWebhooks = await listAlloWebhooksForConnection({
    alloApiClient,
    connectedAccountId,
  }).catch(rethrowTransientAlloErrorAsRetryable('listing webhooks'));
  const reusableWebhooks = connectionWebhooks.filter(
    (webhook) => webhook.isEnabled && webhook.url === webhookUrl,
  );

  const registration = await adoptOrCreateWebhook({
    alloApiClient,
    reusableWebhook:
      reusableWebhooks.find(
        (webhook) => webhook.id === storedRegistration?.webhookId,
      ) ?? reusableWebhooks[0],
    webhookUrl,
  });

  await keyValueStore
    .set(registrationKey, registration)
    .catch(rethrowAsRetryable('storing the registration'));

  await undoRegistrationIfDisconnectedOrThrow({
    connectedAccountId,
    getConnection,
    alloApiClient,
    keyValueStore,
    registrationKey,
    webhookId: registration.webhookId,
  });

  await keyValueStore
    .delete(getAlloRegistrationFailureKey(connectedAccountId))
    .catch((error: unknown) => {
      console.warn(
        `[allo] Could not clear the recorded registration failure of Allo connection ${connectedAccountId}: ${toErrorMessage(error)}`,
      );
    });

  const staleWebhookIds = connectionWebhooks
    .map((webhook) => webhook.id)
    .filter((webhookId) => webhookId !== registration.webhookId);

  // A failed job makes onJobFailure flag a connection whose ingest already works
  await deleteAlloWebhooksOrThrow({
    alloApiClient,
    webhookIds: staleWebhookIds,
  }).catch((error: unknown) => {
    console.warn(
      `[allo] Could not delete stale webhooks ${staleWebhookIds.join(', ')} of Allo connection ${connectedAccountId}: ${toErrorMessage(error)}`,
    );
  });

  return { webhookId: registration.webhookId };
};
