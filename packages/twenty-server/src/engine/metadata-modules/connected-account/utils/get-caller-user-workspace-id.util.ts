import { isDefined } from 'twenty-shared/utils';

import { isUserAuthContext } from 'src/engine/core-modules/auth/guards/is-user-auth-context.guard';
import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';

export const getCallerUserWorkspaceId = (
  authContext: WorkspaceAuthContext | undefined,
): string | undefined => {
  if (!isDefined(authContext) || !isUserAuthContext(authContext)) {
    return undefined;
  }

  return isDefined(authContext.actingWorkflow)
    ? undefined
    : authContext.userWorkspaceId;
};
