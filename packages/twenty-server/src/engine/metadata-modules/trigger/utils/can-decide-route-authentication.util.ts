import { isDefined } from 'twenty-shared/utils';

import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { classifyWorkspaceAuthContext } from 'src/engine/guards/utils/classify-workspace-auth-context.util';

// Only a person or an API key acting directly may open a route to anyone
export const canDecideRouteAuthentication = (
  authContext: WorkspaceAuthContext | undefined,
): boolean => {
  const principal = isDefined(authContext)
    ? classifyWorkspaceAuthContext(authContext)
    : undefined;

  return isDefined(principal) && principal.kind !== 'application';
};
