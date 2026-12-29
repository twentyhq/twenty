import { type Request } from 'express';
import { isDefined } from 'twenty-shared/utils';

import { OAUTH_PROTECTED_RESOURCE_PATHS } from 'src/engine/core-modules/application/application-oauth/constants/oauth-protected-resource-paths.constant';
import { OAUTH_SCOPES } from 'src/engine/core-modules/application/application-oauth/constants/oauth-scopes';
import { InsufficientOAuthScopeException } from 'src/engine/core-modules/application/application-oauth/exceptions/insufficient-oauth-scope.exception';
import { buildOAuthChallenge } from 'src/engine/core-modules/application/application-oauth/utils/build-oauth-challenge.util';

export const assertOAuthScopesCoverRequestOrThrow = ({
  request,
  oAuthScopes,
  isProfileScopeSufficient,
}: {
  request: Pick<Request, 'protocol' | 'get' | 'originalUrl' | 'res'>;
  oAuthScopes: string[] | undefined;
  isProfileScopeSufficient: boolean;
}): void => {
  if (
    !isDefined(oAuthScopes) ||
    oAuthScopes.includes(OAUTH_SCOPES.API) ||
    (isProfileScopeSufficient && oAuthScopes.includes(OAUTH_SCOPES.PROFILE))
  ) {
    return;
  }

  // Set here because the exception filters of the different APIs do not all forward headers
  request.res?.setHeader(
    'WWW-Authenticate',
    buildOAuthChallenge({
      request,
      resourcePath: request.originalUrl.startsWith(
        OAUTH_PROTECTED_RESOURCE_PATHS.MCP,
      )
        ? OAUTH_PROTECTED_RESOURCE_PATHS.MCP
        : OAUTH_PROTECTED_RESOURCE_PATHS.ROOT,
      scopes: [OAUTH_SCOPES.API],
      error: 'insufficient_scope',
    }),
  );

  throw new InsufficientOAuthScopeException();
};
