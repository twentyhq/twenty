import { isDefined } from 'twenty-shared/utils';

import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { type ToolExecutionContext } from 'src/engine/core-modules/tool/types/tool-execution-context.type';
import { type UsageSpenders } from 'src/engine/core-modules/usage/types/usage-spenders.type';
import { buildUsageSpendersFromAuthContext } from 'src/engine/core-modules/usage/utils/build-usage-spenders-from-auth-context.util';

export const buildCodeInterpreterSpenders = ({
  agentId,
  userWorkspaceId,
  authContext,
}: Pick<ToolExecutionContext, 'agentId' | 'userWorkspaceId'> & {
  authContext: WorkspaceAuthContext | undefined;
}): UsageSpenders => {
  const spenders = isDefined(authContext)
    ? buildUsageSpendersFromAuthContext(authContext)
    : { userWorkspaceId };

  // Agents run on workspace credits, never on the personal credits of whoever started them.
  return isDefined(agentId)
    ? { ...spenders, userWorkspaceId: undefined, agentId }
    : spenders;
};
