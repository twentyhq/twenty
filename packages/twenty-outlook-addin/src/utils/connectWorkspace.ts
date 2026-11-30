import { type Session } from '../types/Session';
import { createCodeChallenge } from './createCodeChallenge';
import { createRandomToken } from './createRandomToken';
import { fetchOAuthDiscovery } from './fetchOAuthDiscovery';
import { getAuthCallbackUrl, getAuthStartUrl } from './getAuthDialogUrls';
import { getAuthorizationCode } from './getAuthorizationCode';
import { getOAuthClientId } from './getOAuthClientId';
import { normalizeWorkspaceUrl } from './normalizeWorkspaceUrl';
import { forgetOAuthClientId } from './oauthClientCache';
import { openAuthorizationDialog } from './openAuthorizationDialog';
import { requestTokens } from './requestTokens';
import { writeStoredSession } from './sessionStore';

export const connectWorkspace = async (
  workspaceUrlInput: string,
): Promise<Session> => {
  const issuer = normalizeWorkspaceUrl(workspaceUrlInput);
  const discovery = await fetchOAuthDiscovery(issuer);
  const redirectUri = getAuthCallbackUrl(window.location.origin);
  const clientId = await getOAuthClientId({ discovery, redirectUri });

  const codeVerifier = createRandomToken();
  const state = createRandomToken();
  const codeChallenge = await createCodeChallenge(codeVerifier);

  try {
    const response = await openAuthorizationDialog(
      getAuthStartUrl({
        origin: window.location.origin,
        issuer,
        clientId,
        codeChallenge,
        state,
      }),
    );

    const code = getAuthorizationCode({
      response,
      expectedState: state,
      discovery,
    });

    const session = await requestTokens({
      issuer,
      clientId,
      tokenEndpoint: discovery.token_endpoint,
      parameters: {
        grant_type: 'authorization_code',
        code,
        redirect_uri: redirectUri,
        code_verifier: codeVerifier,
      },
    });

    writeStoredSession(session);

    return session;
  } catch (error) {
    // A deleted registration ends on Twenty's Not found page, indistinguishable from a closed dialog
    forgetOAuthClientId(issuer);

    throw error;
  }
};
