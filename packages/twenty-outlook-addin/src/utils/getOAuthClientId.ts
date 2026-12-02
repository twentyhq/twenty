import { isDefined } from 'twenty-shared/utils';
import { OAUTH_CLIENT_NAME } from '../constants/OAUTH_CLIENT_NAME';
import { OAUTH_SCOPE } from '../constants/OAUTH_SCOPE';
import { type OAuthDiscovery } from '../types/OAuthDiscovery';
import { cacheOAuthClientId, getCachedOAuthClientId } from './oauthClientCache';
import { requestJson } from './requestJson';

// Self-hosted workspaces cannot know the add-in in advance, so it registers itself (RFC 7591) once per workspace.
export const getOAuthClientId = async ({
  discovery,
  redirectUri,
}: {
  discovery: Pick<OAuthDiscovery, 'issuer' | 'registration_endpoint'>;
  redirectUri: string;
}): Promise<string> => {
  const cachedClientId = await getCachedOAuthClientId({
    issuer: discovery.issuer,
    redirectUri,
  });

  if (isDefined(cachedClientId)) {
    return cachedClientId;
  }

  const registration = await requestJson<{ client_id: string }>(
    discovery.registration_endpoint,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        client_name: OAUTH_CLIENT_NAME,
        redirect_uris: [redirectUri],
        grant_types: ['authorization_code', 'refresh_token'],
        response_types: ['code'],
        token_endpoint_auth_method: 'none',
        scope: OAUTH_SCOPE,
      }),
    },
  );

  await cacheOAuthClientId({
    issuer: discovery.issuer,
    redirectUri,
    clientId: registration.client_id,
  });

  return registration.client_id;
};
