import { getUserFromAuthContext } from 'src/engine/core-modules/auth/utils/get-user-from-auth-context.util';
import { type LogicFunctionInvocation } from 'src/engine/core-modules/logic-function/logic-function-executor/types/logic-function-invocation.type';

export const getLogicFunctionInvocationUser = (
  invocation: LogicFunctionInvocation,
): { userId?: string; userWorkspaceId?: string } =>
  invocation.type === 'caller'
    ? getUserFromAuthContext(invocation.authContext)
    : {
        userId: invocation.userId,
        userWorkspaceId: invocation.userWorkspaceId,
      };
