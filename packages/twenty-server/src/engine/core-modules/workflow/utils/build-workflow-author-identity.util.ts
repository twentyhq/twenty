import { isDefined } from 'twenty-shared/utils';

import { type AccessLimit } from 'src/engine/core-modules/auth/types/access-limit.schema';
import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { type RunIdentity } from 'src/engine/core-modules/run-identity/types/run-identity.schema';
import { buildRunLimits } from 'src/engine/core-modules/run-identity/utils/build-run-limits.util';
import { toCallerAuthority } from 'src/engine/core-modules/run-identity/utils/to-caller-authority.util';

export const buildWorkflowAuthorIdentity = (
  authContext: WorkspaceAuthContext | undefined,
): RunIdentity | null => {
  if (
    !isDefined(authContext) ||
    authContext.type === 'system' ||
    authContext.type === 'pendingActivationUser'
  ) {
    return null;
  }

  // The workflow belongs to the custom application, whose access is wider than an authoring application's
  const authorLimits: AccessLimit[] =
    authContext.type === 'application'
      ? [{ type: 'application', applicationId: authContext.application.id }]
      : [];

  return {
    authority: toCallerAuthority(authContext),
    limits: buildRunLimits({
      ...authContext,
      limits: [...(authContext.limits ?? []), ...authorLimits],
    }),
  };
};
