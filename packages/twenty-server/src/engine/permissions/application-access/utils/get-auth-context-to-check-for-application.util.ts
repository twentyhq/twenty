import { isDefined } from 'twenty-shared/utils';

import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';

// An application's own token is not checked against its own application: only a person, API key or agent behind it is
export const getAuthContextToCheckForApplication = ({
  authContext,
  applicationId,
}: {
  authContext: WorkspaceAuthContext;
  applicationId: string;
}): WorkspaceAuthContext | undefined => {
  if (authContext.type === 'application') {
    return authContext.application.id === applicationId &&
      !isDefined(authContext.agentId)
      ? undefined
      : authContext;
  }

  if (
    (authContext.type === 'user' || authContext.type === 'apiKey') &&
    authContext.application?.id === applicationId
  ) {
    return { ...authContext, application: undefined };
  }

  return authContext;
};
