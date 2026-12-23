import { isDefined } from 'twenty-shared/utils';

import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import {
  type RunAuthority,
  type RunIdentity,
} from 'src/engine/core-modules/run-identity/types/run-identity.schema';
import { buildRunLimits } from 'src/engine/core-modules/run-identity/utils/build-run-limits.util';
import {
  AiException,
  AiExceptionCode,
} from 'src/engine/metadata-modules/ai/ai.exception';

const findCallerAuthority = ({
  authContext,
  requestUserWorkspaceId,
}: {
  authContext: WorkspaceAuthContext;
  requestUserWorkspaceId: string | null;
}): RunAuthority | undefined => {
  switch (authContext.type) {
    case 'user':
      return {
        type: 'workspaceMember',
        workspaceMemberId: authContext.workspaceMemberId,
      };
    case 'apiKey':
      return { type: 'apiKey', apiKeyId: authContext.apiKey.id };
    case 'application':
      // A token issued for a user never falls back to the application's own access
      return isDefined(requestUserWorkspaceId)
        ? undefined
        : { type: 'application' };
    default:
      return undefined;
  }
};

export const resolveAgentRunIdentityOrThrow = ({
  authContext,
  requestUserWorkspaceId,
  runAsWorkspaceMemberId,
}: {
  authContext: WorkspaceAuthContext;
  requestUserWorkspaceId: string | null;
  runAsWorkspaceMemberId?: string;
}): RunIdentity => {
  const authority: RunAuthority | undefined = isDefined(runAsWorkspaceMemberId)
    ? { type: 'workspaceMember', workspaceMemberId: runAsWorkspaceMemberId }
    : findCallerAuthority({ authContext, requestUserWorkspaceId });

  if (
    !isDefined(authority) ||
    authContext.type === 'system' ||
    authContext.type === 'pendingActivationUser'
  ) {
    throw new AiException(
      'An AI run requires a workspace member, an API key or an application',
      AiExceptionCode.RUN_AGENT_NOT_ALLOWED,
    );
  }

  return { authority, limits: buildRunLimits(authContext) };
};
