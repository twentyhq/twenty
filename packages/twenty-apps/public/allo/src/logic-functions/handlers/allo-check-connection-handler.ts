import { isNonEmptyString } from '@sniptt/guards';
import {
  type CheckConnectionPayload,
  type CheckConnectionResult,
} from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { type AlloApiClient } from 'src/logic-functions/types/allo-api-client.type';
import { type AlloWebhook } from 'src/logic-functions/types/allo-webhook.type';
import { type GetConnection } from 'src/logic-functions/types/get-connection.type';
import { type KeyValueStore } from 'src/logic-functions/types/key-value-store.type';
import { getAlloRegistrationFailureKey } from 'src/logic-functions/utils/get-allo-registration-failure-key.util';
import { getAlloWebhookRegistrationKey } from 'src/logic-functions/utils/get-allo-webhook-registration-key.util';
import { isAlloUnauthorizedError } from 'src/logic-functions/utils/is-allo-unauthorized-error.util';
import { parseAlloWebhookRegistration } from 'src/logic-functions/utils/parse-allo-webhook-registration.util';

type CheckConnectionProblem = { title: string; description: string };

const NOT_SENDING_CALLS: CheckConnectionProblem = {
  title: 'Allo is not sending calls to Twenty',
  description:
    'Twenty could not set up Allo to send it calls. Reconnect with the same API key to try again.',
};

const WEBHOOK_DELETED: CheckConnectionProblem = {
  title: 'Allo is not sending calls to Twenty',
  description:
    'The link that sends calls to Twenty was deleted in Allo. Reconnect with the same API key to restore it.',
};

const WEBHOOK_DISABLED: CheckConnectionProblem = {
  title: 'Allo stopped sending calls to Twenty',
  description:
    'Allo turned off the link to Twenty after failing to reach it for 5 days. Reconnect with the same API key to turn it back on.',
};

const API_KEY_REJECTED: CheckConnectionProblem = {
  title: 'This Allo API key no longer works',
  description:
    'Allo refused the key, so calls are not logged. Create a key with the WEBHOOKS_READ_WRITE scope in Allo under Settings, API, then reconnect with it.',
};

const buildReconnectLocationOrNull = ({
  applicationId,
  payload,
}: {
  applicationId: string | undefined;
  payload: Pick<
    CheckConnectionPayload,
    'connectionProviderName' | 'connectedAccountId'
  >;
}): string | null => {
  if (!isNonEmptyString(applicationId)) {
    return null;
  }

  const searchParameters = new URLSearchParams({
    reconnectingConnectedAccountId: payload.connectedAccountId,
  });

  return `/settings/applications/${encodeURIComponent(applicationId)}/connect/${encodeURIComponent(payload.connectionProviderName)}?${searchParameters.toString()}`;
};

const listWebhooksOrNullIfKeyRejected = (
  alloApiClient: Pick<AlloApiClient, 'listWebhooks'>,
): Promise<AlloWebhook[] | null> =>
  alloApiClient.listWebhooks().catch((error: unknown) => {
    if (isAlloUnauthorizedError(error)) {
      return null;
    }

    throw error;
  });

const findProblemOrThrow = async ({
  connectedAccountId,
  getConnection,
  createAlloApiClient,
  keyValueStore,
}: {
  connectedAccountId: string;
  getConnection: GetConnection;
  createAlloApiClient: (apiKey: string) => Pick<AlloApiClient, 'listWebhooks'>;
  keyValueStore: Pick<KeyValueStore, 'get'>;
}): Promise<CheckConnectionProblem | null> => {
  const registration = parseAlloWebhookRegistration(
    await keyValueStore.get(getAlloWebhookRegistrationKey(connectedAccountId)),
  );

  // On-connect is queued, so a connection seconds old has no registration yet
  if (!isDefined(registration)) {
    const recordedFailure = await keyValueStore.get(
      getAlloRegistrationFailureKey(connectedAccountId),
    );

    return isDefined(recordedFailure) ? NOT_SENDING_CALLS : null;
  }

  const { accessToken } = await getConnection(connectedAccountId);

  if (!isNonEmptyString(accessToken)) {
    throw new Error(`Allo connection ${connectedAccountId} has no API key`);
  }

  const webhooks = await listWebhooksOrNullIfKeyRejected(
    createAlloApiClient(accessToken),
  );

  if (!isDefined(webhooks)) {
    return API_KEY_REJECTED;
  }

  const registeredWebhook = webhooks.find(
    (webhook) => webhook.id === registration.webhookId,
  );

  if (!isDefined(registeredWebhook)) {
    return WEBHOOK_DELETED;
  }

  return registeredWebhook.isEnabled ? null : WEBHOOK_DISABLED;
};

export const alloCheckConnectionHandler = async ({
  payload,
  applicationId,
  getConnection,
  createAlloApiClient,
  keyValueStore,
}: {
  payload: Pick<
    CheckConnectionPayload,
    'connectionProviderName' | 'connectedAccountId'
  >;
  applicationId: string | undefined;
  getConnection: GetConnection;
  createAlloApiClient: (apiKey: string) => Pick<AlloApiClient, 'listWebhooks'>;
  keyValueStore: Pick<KeyValueStore, 'get'>;
}): Promise<CheckConnectionResult> => {
  const problem = await findProblemOrThrow({
    connectedAccountId: payload.connectedAccountId,
    getConnection,
    createAlloApiClient,
    keyValueStore,
  });

  if (!isDefined(problem)) {
    return { status: 'OK' };
  }

  const reconnectLocation = buildReconnectLocationOrNull({
    applicationId,
    payload,
  });

  return {
    status: 'ERROR',
    ...problem,
    ...(isDefined(reconnectLocation)
      ? { action: { label: 'Reconnect', location: reconnectLocation } }
      : {}),
  };
};
