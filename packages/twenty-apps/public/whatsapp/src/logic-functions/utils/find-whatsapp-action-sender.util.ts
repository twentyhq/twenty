import { isNonEmptyString, isString } from '@sniptt/guards';
import {
  type AppConnection,
  listConnections,
  type LogicFunctionExecutionContext,
} from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { WHATSAPP_PROVIDER_NAME } from 'src/constants/whatsapp-provider-name.constant';
import { getWhatsappPhoneHandleFromNumber } from 'src/logic-functions/utils/get-whatsapp-phone-handle.util';

type WhatsappActionSender =
  { connectedAccountId: string; unipileAccountId: string } | { error: string };

// listConnections runs as the application and also returns other members' personal accounts
const isAllowedSenderConnection = ({
  connection,
  userWorkspaceId,
}: {
  connection: Pick<AppConnection, 'scope' | 'userWorkspaceId'>;
  userWorkspaceId: string | null;
}): boolean =>
  connection.scope === 'WORKSPACE' ||
  (isDefined(userWorkspaceId) &&
    connection.userWorkspaceId === userWorkspaceId);

const isSenderConnection = ({
  connection,
  senderName,
}: {
  connection: Pick<AppConnection, 'id' | 'name' | 'handle'>;
  senderName: string;
}): boolean => {
  const senderPhoneHandle = getWhatsappPhoneHandleFromNumber(senderName);

  return [connection.id, connection.name, connection.handle].some((value) => {
    if (value?.trim().toLowerCase() === senderName.toLowerCase()) {
      return true;
    }

    return isNonEmptyString(senderPhoneHandle) && value === senderPhoneHandle;
  });
};

export const findWhatsappActionSender = async ({
  sender,
  context,
}: {
  sender: unknown;
  context: Pick<LogicFunctionExecutionContext, 'userWorkspaceId'>;
}): Promise<WhatsappActionSender> => {
  const connections = (
    await listConnections({ providerName: WHATSAPP_PROVIDER_NAME })
  ).filter((connection) =>
    isAllowedSenderConnection({
      connection,
      userWorkspaceId: context.userWorkspaceId,
    }),
  );

  if (connections.length === 0) {
    return {
      error: isDefined(context.userWorkspaceId)
        ? 'Connect your WhatsApp account before running this action.'
        : 'This workflow does not run as a member, so it cannot send from a personal WhatsApp account. Run it manually as the member whose account sends.',
    };
  }

  const senderName = isString(sender) ? sender.trim() : '';
  const senderConnections = isNonEmptyString(senderName)
    ? connections.filter((connection) =>
        isSenderConnection({ connection, senderName }),
      )
    : connections;

  if (senderConnections.length !== 1) {
    const connectionNames = connections.map(({ name }) => name).join(', ');

    return {
      error:
        senderConnections.length === 0
          ? `No WhatsApp account you can send from matches "${senderName}". Available accounts: ${connectionNames}.`
          : `Several WhatsApp accounts are available, set the sender to one of: ${connectionNames}.`,
    };
  }

  const [{ id, name, externalAccountId }] = senderConnections;

  if (!isNonEmptyString(externalAccountId)) {
    return {
      error: `WhatsApp account ${name} has no Unipile account, reconnect it.`,
    };
  }

  return { connectedAccountId: id, unipileAccountId: externalAccountId };
};
