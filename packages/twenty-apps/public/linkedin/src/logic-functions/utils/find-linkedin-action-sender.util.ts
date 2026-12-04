import { isNonEmptyString, isString } from '@sniptt/guards';
import {
  type AppConnection,
  listConnections,
  type LogicFunctionExecutionContext,
} from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { LINKEDIN_PROVIDER_NAME } from 'src/constants/linkedin-provider-name.constant';

type LinkedinActionSender =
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

export const findLinkedinActionSender = async ({
  sender,
  context,
}: {
  sender: unknown;
  context: Pick<LogicFunctionExecutionContext, 'userWorkspaceId'>;
}): Promise<LinkedinActionSender> => {
  const connections = (
    await listConnections({ providerName: LINKEDIN_PROVIDER_NAME })
  ).filter((connection) =>
    isAllowedSenderConnection({
      connection,
      userWorkspaceId: context.userWorkspaceId,
    }),
  );

  if (connections.length === 0) {
    return {
      error: isDefined(context.userWorkspaceId)
        ? 'Connect your LinkedIn account before running this action.'
        : 'This workflow does not run as a member, so it cannot send from a personal LinkedIn account. Run it manually as the member whose account sends.',
    };
  }

  const senderName = isString(sender) ? sender.trim() : '';
  const senderConnections = isNonEmptyString(senderName)
    ? connections.filter((connection) =>
        [connection.id, connection.name, connection.handle].some(
          (value) => value?.trim().toLowerCase() === senderName.toLowerCase(),
        ),
      )
    : connections;

  if (senderConnections.length !== 1) {
    const connectionNames = connections.map(({ name }) => name).join(', ');

    return {
      error:
        senderConnections.length === 0
          ? `No LinkedIn account you can send from matches "${senderName}". Available accounts: ${connectionNames}.`
          : `Several LinkedIn accounts are available, set the sender to one of: ${connectionNames}.`,
    };
  }

  const [{ id, name, externalAccountId }] = senderConnections;

  if (!isNonEmptyString(externalAccountId)) {
    return {
      error: `LinkedIn account ${name} has no Unipile account, reconnect it.`,
    };
  }

  return { connectedAccountId: id, unipileAccountId: externalAccountId };
};
