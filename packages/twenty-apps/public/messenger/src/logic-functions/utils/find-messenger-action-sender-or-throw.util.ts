import { isNonEmptyArray, isNonEmptyString, isString } from '@sniptt/guards';
import {
  type AppConnection,
  findConnectionForRequest,
  listConnections,
  listMessageChannels,
  type LogicFunctionExecutionContext,
} from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { MESSENGER_PROVIDER_NAME } from 'src/constants/messenger-unipile.constant';

type ActionContext = Pick<LogicFunctionExecutionContext, 'userWorkspaceId'>;

const normalizeSenderAccount = (value: string): string =>
  value.trim().replace(/^@/, '').toLowerCase();

const formatSenderAccounts = (connections: AppConnection[]): string =>
  connections
    .map(({ id, name, handle }) => {
      const account = name === handle ? handle : `${handle} (${name})`;
      const isHandleShared = connections.some(
        (connection) =>
          connection.id !== id &&
          normalizeSenderAccount(connection.handle) ===
            normalizeSenderAccount(handle),
      );

      return isHandleShared ? `${account} [id ${id}]` : account;
    })
    .join(', ');

const isConnectionAvailableToRun = ({
  connection: { scope, userWorkspaceId },
  context,
}: {
  connection: Pick<AppConnection, 'scope' | 'userWorkspaceId'>;
  context: ActionContext;
}): boolean =>
  scope === 'WORKSPACE' ||
  (isDefined(context.userWorkspaceId) &&
    userWorkspaceId === context.userWorkspaceId);

// listConnections also returns the connections core archived on disconnect, which keep no syncing channel
const listSenderConnections = async (
  context: ActionContext,
): Promise<AppConnection[]> => {
  const connections = (
    await listConnections({ providerName: MESSENGER_PROVIDER_NAME })
  ).filter(
    (connection) =>
      !isDefined(connection.authFailedAt) &&
      isConnectionAvailableToRun({ connection, context }),
  );

  if (!isNonEmptyArray(connections)) {
    return [];
  }

  const syncingConnectionIds = new Set(
    (await listMessageChannels())
      .filter(({ isSyncEnabled }) => isSyncEnabled)
      .map(({ connectedAccountId }) => connectedAccountId),
  );

  return connections.filter(({ id }) => syncingConnectionIds.has(id));
};

const findSenderConnectionOrThrow = async ({
  senderAccount,
  context,
}: {
  senderAccount: string;
  context: ActionContext;
}): Promise<AppConnection | undefined> => {
  const connections = await listSenderConnections(context);
  const availableAccounts = formatSenderAccounts(connections);

  if (isNonEmptyString(senderAccount)) {
    const normalizedSenderAccount = normalizeSenderAccount(senderAccount);
    const namedConnections = connections.filter(
      ({ id, handle }) =>
        id === senderAccount ||
        normalizeSenderAccount(handle) === normalizedSenderAccount,
    );

    if (!isNonEmptyArray(namedConnections)) {
      throw new Error(
        `No Messenger account ${senderAccount} is available to this run. Available accounts: ${availableAccounts || 'none'}.`,
      );
    }

    if (namedConnections.length > 1) {
      throw new Error(
        `Several Messenger accounts use the handle ${senderAccount}, so name the one to use by its id: ${formatSenderAccounts(namedConnections)}.`,
      );
    }

    return namedConnections[0];
  }

  if (connections.length > 1) {
    throw new Error(
      `Several Messenger accounts are available to this run, so name the one to use: ${availableAccounts}.`,
    );
  }

  return connections[0];
};

const findRequestedConnection = async ({
  connectionId,
  context,
}: {
  connectionId: string;
  context: ActionContext;
}): Promise<AppConnection | null> =>
  findConnectionForRequest(
    (await listConnections({ providerName: MESSENGER_PROVIDER_NAME })).filter(
      ({ id }) => id === connectionId,
    ),
    context,
  );

export const findMessengerActionSenderOrThrow = async ({
  connectedAccountId,
  senderAccount,
  context,
}: {
  connectedAccountId: unknown;
  senderAccount?: unknown;
  context: ActionContext;
}): Promise<{ connectedAccountId: string; unipileAccountId: string }> => {
  const connectionId = isString(connectedAccountId)
    ? connectedAccountId.trim()
    : '';

  const connection = isNonEmptyString(connectionId)
    ? await findRequestedConnection({ connectionId, context })
    : await findSenderConnectionOrThrow({
        senderAccount: isString(senderAccount) ? senderAccount.trim() : '',
        context,
      });

  if (!isDefined(connection) && !isNonEmptyString(connectionId)) {
    throw new Error(
      'No Messenger account is available to this run. Connect one in the Messenger app settings.',
    );
  }

  if (!isDefined(connection)) {
    throw new Error(
      'This Messenger account is unavailable to this run. A personal account only works in a workflow that runs as its owner: launched manually by them, or created by them when an automatic trigger starts it.',
    );
  }

  if (!isNonEmptyString(connection.externalAccountId)) {
    throw new Error(
      'This Messenger account has no Unipile account. Reconnect it.',
    );
  }

  return {
    connectedAccountId: connection.id,
    unipileAccountId: connection.externalAccountId,
  };
};
