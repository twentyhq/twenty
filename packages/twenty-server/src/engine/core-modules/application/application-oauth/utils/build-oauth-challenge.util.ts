import { type Request } from 'express';
import { isDefined } from 'twenty-shared/utils';

import { OAUTH_PROTECTED_RESOURCE_PATHS } from 'src/engine/core-modules/application/application-oauth/constants/oauth-protected-resource-paths.constant';
import { type OAuthScope } from 'src/engine/core-modules/application/application-oauth/constants/oauth-scopes';
import { getRequestBaseUrl } from 'src/utils/get-request-base-url.util';

// RFC 6750 §3 WWW-Authenticate value, with the RFC 9728 pointer the MCP authorization spec asks for
export const buildOAuthChallenge = ({
  request,
  scopes,
  error,
}: {
  request: Pick<Request, 'protocol' | 'get' | 'originalUrl'>;
  scopes: OAuthScope[];
  error?: 'insufficient_scope';
}): string => {
  const resourcePath = request.originalUrl.startsWith(
    OAUTH_PROTECTED_RESOURCE_PATHS.MCP,
  )
    ? OAUTH_PROTECTED_RESOURCE_PATHS.MCP
    : OAUTH_PROTECTED_RESOURCE_PATHS.ROOT;

  const parameters = [
    ...(isDefined(error) ? [`error="${error}"`] : []),
    `resource_metadata="${getRequestBaseUrl(request)}/.well-known/oauth-protected-resource${resourcePath}"`,
    `scope="${scopes.join(' ')}"`,
  ];

  return `Bearer ${parameters.join(', ')}`;
};
