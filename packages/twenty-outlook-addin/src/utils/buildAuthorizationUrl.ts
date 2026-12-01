import { OAUTH_SCOPE } from '../constants/OAUTH_SCOPE';
import { i18n } from '../shared/i18n';
import { isAllowedWorkspaceUrl } from './isAllowedWorkspaceUrl';

export const buildAuthorizationUrl = ({
  authorizationEndpoint,
  clientId,
  redirectUri,
  codeChallenge,
  state,
}: {
  authorizationEndpoint: string;
  clientId: string;
  redirectUri: string;
  codeChallenge: string;
  state: string;
}): string => {
  const authorizationUrl = new URL(authorizationEndpoint);

  if (!isAllowedWorkspaceUrl(authorizationUrl)) {
    throw new Error(i18n._('Twenty returned an invalid OAuth configuration.'));
  }

  const parameters = {
    client_id: clientId,
    response_type: 'code',
    redirect_uri: redirectUri,
    scope: OAUTH_SCOPE,
    state,
    code_challenge: codeChallenge,
    code_challenge_method: 'S256',
  };

  for (const [name, value] of Object.entries(parameters)) {
    authorizationUrl.searchParams.set(name, value);
  }

  return authorizationUrl.href;
};
