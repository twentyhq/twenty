import { isDefined } from 'twenty-shared/utils';

import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { type RunIdentity } from 'src/engine/core-modules/run-identity/types/run-identity.schema';
import { buildRunLimits } from 'src/engine/core-modules/run-identity/utils/build-run-limits.util';
import { toCallerAuthority } from 'src/engine/core-modules/run-identity/utils/to-caller-authority.util';
import {
  AiException,
  AiExceptionCode,
} from 'src/engine/metadata-modules/ai/ai.exception';

export const resolveAgentRunIdentityOrThrow = ({
  authContext,
  requestUserWorkspaceId,
  runAsWorkspaceMemberId,
}: {
  authContext: WorkspaceAuthContext;
  requestUserWorkspaceId: string | null;
  runAsWorkspaceMemberId?: string;
}): RunIdentity => {
  // A token issued for a user never falls back to the application's own access
  const isUserTokenWithoutUser =
    authContext.type === 'application' &&
    isDefined(requestUserWorkspaceId) &&
    !isDefined(runAsWorkspaceMemberId);

  if (
    isUserTokenWithoutUser ||
    authContext.type === 'system' ||
    authContext.type === 'pendingActivationUser'
  ) {
    throw new AiException(
      'An AI run requires a workspace member, an API key or an application',
      AiExceptionCode.RUN_AGENT_NOT_ALLOWED,
    );
  }

  return {
    authority: isDefined(runAsWorkspaceMemberId)
      ? { type: 'workspaceMember', workspaceMemberId: runAsWorkspaceMemberId }
      : toCallerAuthority(authContext),
    limits: buildRunLimits(authContext),
  };
};
