import { type Request } from 'express';
import { isDefined } from 'twenty-shared/utils';

import { type OAUTH_PROTECTED_RESOURCE_PATHS } from 'src/engine/core-modules/application/application-oauth/constants/oauth-protected-resource-paths.constant';
import { type OAuthScope } from 'src/engine/core-modules/application/application-oauth/constants/oauth-scopes';
import { getRequestBaseUrl } from 'src/utils/get-request-base-url.util';

// RFC 6750 §3 WWW-Authenticate value, with the RFC 9728 pointer the MCP authorization spec asks for
export const buildOAuthChallenge = ({
  request,
  resourcePath,
  scopes,
  error,
}: {
  request: Pick<Request, 'protocol' | 'get'>;
  resourcePath: (typeof OAUTH_PROTECTED_RESOURCE_PATHS)[keyof typeof OAUTH_PROTECTED_RESOURCE_PATHS];
  scopes: OAuthScope[];
  error?: 'insufficient_scope';
}): string => {
  const parameters = [
    ...(isDefined(error) ? [`error="${error}"`] : []),
    `resource_metadata="${getRequestBaseUrl(request)}/.well-known/oauth-protected-resource${resourcePath}"`,
    `scope="${scopes.join(' ')}"`,
  ];

  return `Bearer ${parameters.join(', ')}`;
};
