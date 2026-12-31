import { isDefined } from 'twenty-shared/utils';

import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { classifyWorkspaceAuthContext } from 'src/engine/guards/utils/classify-workspace-auth-context.util';

export const canDecideRouteAuthentication = (
  authContext: WorkspaceAuthContext | undefined,
): boolean => {
  const principal = isDefined(authContext)
    ? classifyWorkspaceAuthContext(authContext)
    : undefined;

  return isDefined(principal) && principal.kind !== 'application';
};
