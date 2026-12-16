import { isNonEmptyString, isString } from '@sniptt/guards';
import {
  findConnectionForRequest,
  listConnections,
  type LogicFunctionExecutionContext,
} from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { WHATSAPP_PROVIDER_NAME } from 'src/constants/whatsapp-provider-name.constant';

export const findWhatsappActionSenderOrThrow = async ({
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
    providerName: WHATSAPP_PROVIDER_NAME,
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
      'No WhatsApp account is available to this run. Connect one in the WhatsApp app settings.',
    );
  }

  if (!isDefined(connection)) {
    throw new Error(
      'This WhatsApp account is unavailable to this run. A personal account only works in a workflow that runs as its owner: launched manually by them, or created by them when an automatic trigger starts it.',
    );
  }

  if (!isNonEmptyString(connection.externalAccountId)) {
    throw new Error(
      'This WhatsApp account has no Unipile account. Reconnect it.',
    );
  }

  return {
    connectedAccountId: connection.id,
    unipileAccountId: connection.externalAccountId,
  };
};
