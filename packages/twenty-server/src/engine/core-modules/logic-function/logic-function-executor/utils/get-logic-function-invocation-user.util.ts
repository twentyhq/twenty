import { isDefined } from 'twenty-shared/utils';

import { isUserAuthContext } from 'src/engine/core-modules/auth/guards/is-user-auth-context.guard';
import { type LogicFunctionInvocation } from 'src/engine/core-modules/logic-function/logic-function-executor/types/logic-function-invocation.type';

export const getLogicFunctionInvocationUser = (
  invocation: LogicFunctionInvocation,
): { userId?: string; userWorkspaceId?: string } => {
  if (invocation.type === 'trigger') {
    return {
      ...(isDefined(invocation.userId) ? { userId: invocation.userId } : {}),
      ...(isDefined(invocation.userWorkspaceId)
        ? { userWorkspaceId: invocation.userWorkspaceId }
        : {}),
    };
  }

  return isDefined(invocation.authContext) &&
    isUserAuthContext(invocation.authContext)
    ? {
        userId: invocation.authContext.user.id,
        userWorkspaceId: invocation.authContext.userWorkspaceId,
      }
    : {};
};
