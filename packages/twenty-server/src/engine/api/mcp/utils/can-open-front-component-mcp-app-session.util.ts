import { isDefined } from 'twenty-shared/utils';

import { FRONT_COMPONENT_MCP_APP_SESSION_AUTH_PRINCIPALS } from 'src/engine/api/mcp/constants/front-component-mcp-app-session-auth-principals.constant';
import { isRoleLimitedOAuthClient } from 'src/engine/core-modules/application/utils/is-role-limited-oauth-client.util';
import {
  type UserWorkspaceAuthContext,
  type WorkspaceAuthContext,
} from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { classifyWorkspaceAuthContext } from 'src/engine/guards/utils/classify-workspace-auth-context.util';
import { isAuthPrincipalVariantAccepted } from 'src/engine/guards/utils/is-auth-principal-variant-accepted.util';

export const canOpenFrontComponentMcpAppSession = (
  authContext: WorkspaceAuthContext | undefined,
): authContext is UserWorkspaceAuthContext => {
  if (authContext?.type !== 'user') {
    return false;
  }

  const authPrincipalVariant = classifyWorkspaceAuthContext(authContext);

  // The session token carries the member's access alone, which would widen a client's own role
  return (
    isDefined(authPrincipalVariant) &&
    isAuthPrincipalVariantAccepted({
      authPrincipalGuardConfig: FRONT_COMPONENT_MCP_APP_SESSION_AUTH_PRINCIPALS,
      authPrincipalVariant,
    }) &&
    !isRoleLimitedOAuthClient(authContext.application)
  );
};
