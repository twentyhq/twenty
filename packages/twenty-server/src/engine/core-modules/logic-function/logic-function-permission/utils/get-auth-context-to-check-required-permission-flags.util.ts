import { isDefined } from 'twenty-shared/utils';

import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';

// An application's own token needs none of the flags its application declares: only a person, API key or agent behind it is checked
export const getAuthContextToCheckRequiredPermissionFlags = ({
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
