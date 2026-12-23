import { isDefined } from 'twenty-shared/utils';

import {
  AuthException,
  AuthExceptionCode,
} from 'src/engine/core-modules/auth/auth.exception';
import { JwtTokenTypeEnum } from 'src/engine/core-modules/auth/types/jwt-token-type.enum';
import { type RawAuthContext } from 'src/engine/core-modules/auth/types/raw-auth-context.type';
import { type UserSessionVariant } from 'src/engine/core-modules/auth/types/user-session-variant.type';
import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { buildApiKeyAuthContext } from 'src/engine/core-modules/auth/utils/build-api-key-auth-context.util';
import { buildApplicationAuthContext } from 'src/engine/core-modules/auth/utils/build-application-auth-context.util';
import { buildPendingActivationUserAuthContext } from 'src/engine/core-modules/auth/utils/build-pending-activation-user-auth-context.util';
import { buildUserAuthContext } from 'src/engine/core-modules/auth/utils/build-user-auth-context.util';
import { getUserSessionVariantFromImpersonationContext } from 'src/engine/guards/utils/get-user-session-variant-from-impersonation-context.util';

// an express Request carries these same fields
type AuthenticatedRequest = Pick<
  RawAuthContext,
  | 'user'
  | 'apiKey'
  | 'application'
  | 'agentId'
  | 'workspace'
  | 'workspaceMemberId'
  | 'workspaceMember'
  | 'userWorkspaceId'
  | 'impersonationContext'
  | 'tokenType'
  | 'limits'
>;

const getUserSessionVariant = (
  req: AuthenticatedRequest,
): UserSessionVariant => {
  if (req.tokenType === JwtTokenTypeEnum.PLAYGROUND) {
    return 'playground';
  }

  return getUserSessionVariantFromImpersonationContext(
    req.impersonationContext,
  );
};

export const buildWorkspaceAuthContextFromRequest = (
  req: AuthenticatedRequest,
): WorkspaceAuthContext => {
  if (isDefined(req.apiKey)) {
    return buildApiKeyAuthContext({
      workspace: req.workspace!,
      apiKey: req.apiKey,
    });
  }

  if (
    isDefined(req.userWorkspaceId) &&
    isDefined(req.workspaceMemberId) &&
    isDefined(req.workspaceMember) &&
    isDefined(req.user)
  ) {
    return buildUserAuthContext({
      workspace: req.workspace!,
      userWorkspaceId: req.userWorkspaceId,
      user: req.user,
      workspaceMemberId: req.workspaceMemberId,
      workspaceMember: req.workspaceMember,
      userSessionVariant: getUserSessionVariant(req),
      application: req.application,
      agentId: req.agentId,
      limits: req.limits,
    });
  }

  if (isDefined(req.application)) {
    return buildApplicationAuthContext({
      workspace: req.workspace!,
      application: req.application,
      agentId: req.agentId,
      limits: req.limits,
    });
  }

  if (isDefined(req.userWorkspaceId) && isDefined(req.user)) {
    return buildPendingActivationUserAuthContext({
      workspace: req.workspace!,
      userWorkspaceId: req.userWorkspaceId,
      user: req.user,
    });
  }

  throw new AuthException(
    'No authentication context found',
    AuthExceptionCode.UNAUTHENTICATED,
  );
};
