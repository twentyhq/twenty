import { isDefined } from 'twenty-shared/utils';

import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { classifyWorkspaceAuthContext } from 'src/engine/guards/utils/classify-workspace-auth-context.util';

// Only a person or an API key may open a route to anyone. An AI run always carries
// the application it runs under, and only sometimes the id of its agent.
export const canDecideRouteAuthentication = (
  authContext: WorkspaceAuthContext | undefined,
): boolean => {
  if (!isDefined(authContext)) {
    return false;
  }

  if (authContext.type === 'apiKey') {
    return (
      !isDefined(authContext.application) && !isDefined(authContext.agentId)
    );
  }

  const kind = classifyWorkspaceAuthContext(authContext)?.kind;

  return kind === 'userSession' || kind === 'oauthClient';
};
