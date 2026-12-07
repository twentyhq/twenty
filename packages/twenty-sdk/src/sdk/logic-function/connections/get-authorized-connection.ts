import { type LogicFunctionExecutionContext } from 'twenty-shared/logic-function';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import { AppConnectionNotAuthorizedError } from '@/sdk/logic-function/connections/errors/app-connection-not-authorized.error';
import { getConnection } from '@/sdk/logic-function/connections/get-connection';
import { type AppConnection } from '@/sdk/logic-function/connections/types/app-connection.type';

// getConnection returns any connection of the app; a run may only act with the ones it was granted
export const getAuthorizedConnection = async ({
  connectionId,
  context,
}: {
  connectionId: string;
  context: Pick<
    LogicFunctionExecutionContext,
    'userWorkspaceId' | 'authorizedConnectionIds'
  >;
}): Promise<AppConnection> => {
  const connection = await getConnection(connectionId);

  // Servers older than the connection input send no authorizedConnectionIds
  const isAuthorized =
    (isNonEmptyArray(context.authorizedConnectionIds) &&
      context.authorizedConnectionIds.includes(connection.id)) ||
    connection.scope === 'WORKSPACE' ||
    (isDefined(context.userWorkspaceId) &&
      connection.userWorkspaceId === context.userWorkspaceId);

  if (!isAuthorized) {
    throw new AppConnectionNotAuthorizedError(connectionId);
  }

  return connection;
};
