import { isNonEmptyString } from '@sniptt/guards';
import {
  type AppConnection,
  listConnections,
  type LogicFunctionExecutionContext,
} from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { MESSENGER_PROVIDER_NAME } from 'src/constants/messenger-unipile.constant';

type OwnMessengerConnections = {
  connections: AppConnection[];
  requestedConnection: AppConnection | undefined;
};

export const findOwnMessengerConnections = async ({
  context,
  requestBody,
}: {
  context: Pick<LogicFunctionExecutionContext, 'userWorkspaceId'>;
  requestBody?: Record<string, unknown> | null;
}): Promise<OwnMessengerConnections> => {
  if (!isDefined(context.userWorkspaceId)) {
    return { connections: [], requestedConnection: undefined };
  }

  const connections = (
    await listConnections({ providerName: MESSENGER_PROVIDER_NAME })
  )
    .filter(
      (connection) => connection.userWorkspaceId === context.userWorkspaceId,
    )
    .sort(
      (first, second) =>
        first.name.localeCompare(second.name) ||
        first.id.localeCompare(second.id),
    );

  const requestedConnectionId = requestBody?.connectedAccountId;

  return {
    connections,
    requestedConnection: isNonEmptyString(requestedConnectionId)
      ? connections.find(({ id }) => id === requestedConnectionId)
      : connections[0],
  };
};
