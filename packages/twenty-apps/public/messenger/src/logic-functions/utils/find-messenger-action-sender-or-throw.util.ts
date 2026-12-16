import { isNonEmptyString, isString } from '@sniptt/guards';
import {
  findConnectionForRequest,
  listConnections,
  type LogicFunctionExecutionContext,
} from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { MESSENGER_PROVIDER_NAME } from 'src/constants/messenger-unipile.constant';

export const findMessengerActionSenderOrThrow = async ({
  connectedAccountId,
  context,
}: {
  connectedAccountId: unknown;
  context: Pick<LogicFunctionExecutionContext, 'userWorkspaceId'>;
}): Promise<{ connectedAccountId: string; unipileAccountId: string }> => {
  const connectionId = isString(connectedAccountId)
    ? connectedAccountId.trim()
    : '';

  const connections = await listConnections({
    providerName: MESSENGER_PROVIDER_NAME,
  });
  // AI tool calls cannot pick an account, so they run with the caller's own
  const connection = findConnectionForRequest(
    isNonEmptyString(connectionId)
      ? connections.filter(({ id }) => id === connectionId)
      : connections,
    context,
  );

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
