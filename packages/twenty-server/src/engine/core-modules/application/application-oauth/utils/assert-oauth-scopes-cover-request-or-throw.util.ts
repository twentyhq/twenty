import { type Request } from 'express';
import { isDefined } from 'twenty-shared/utils';

import { OAUTH_SCOPES } from 'src/engine/core-modules/application/application-oauth/constants/oauth-scopes';
import { OAUTH_USERINFO_PATH } from 'src/engine/core-modules/application/application-oauth/constants/oauth-userinfo-path.constant';
import { InsufficientOAuthScopeException } from 'src/engine/core-modules/application/application-oauth/exceptions/insufficient-oauth-scope.exception';
import { buildOAuthChallenge } from 'src/engine/core-modules/application/application-oauth/utils/build-oauth-challenge.util';

export const assertOAuthScopesCoverRequestOrThrow = ({
  request,
  oAuthScopes,
}: {
  request: Pick<Request, 'protocol' | 'get' | 'originalUrl' | 'res'>;
  oAuthScopes: string[] | undefined;
}): void => {
  if (
    !isDefined(oAuthScopes) ||
    oAuthScopes.includes(OAUTH_SCOPES.API) ||
    (oAuthScopes.includes(OAUTH_SCOPES.PROFILE) &&
      request.originalUrl.split('?')[0] === OAUTH_USERINFO_PATH)
  ) {
    return;
  }

  // Set here because the exception filters of the different APIs do not all forward headers
  request.res?.setHeader(
    'WWW-Authenticate',
    buildOAuthChallenge({
      request,
      scopes: [OAUTH_SCOPES.API],
      error: 'insufficient_scope',
    }),
  );

  throw new InsufficientOAuthScopeException();
};
