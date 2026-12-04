import { type LogicFunctionExecutionContext } from 'twenty-shared/logic-function';
import { isDefined } from 'twenty-shared/utils';

import { AppConnectionNotAuthorizedError } from '@/sdk/logic-function/connections/errors/app-connection-not-authorized.error';
import { getConnection } from '@/sdk/logic-function/connections/get-connection';
import { type AppConnection } from '@/sdk/logic-function/connections/types/app-connection.type';

// getConnection reads with the application token, so it returns any connection of the app; this keeps
// to the ones the run may act with: checked by the server when a workflow step was saved, shared with
// the workspace, or owned by the member running the function.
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
  const authorizedConnectionIds: unknown = context.authorizedConnectionIds;

  const isAuthorized =
    (Array.isArray(authorizedConnectionIds) &&
      authorizedConnectionIds.includes(connection.id)) ||
    connection.scope === 'WORKSPACE' ||
    (isDefined(context.userWorkspaceId) &&
      connection.userWorkspaceId === context.userWorkspaceId);

  if (!isAuthorized) {
    throw new AppConnectionNotAuthorizedError(connectionId);
  }

  return connection;
};
