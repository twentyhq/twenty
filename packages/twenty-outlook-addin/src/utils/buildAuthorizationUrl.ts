import { OAUTH_SCOPE } from '../constants/OAUTH_SCOPE';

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
