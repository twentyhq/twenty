import { doNotTranslate } from 'twenty-shared/i18n';

import { type Session } from '../types/Session';
import { createCodeChallenge } from './createCodeChallenge';
import { createRandomToken } from './createRandomToken';
import { fetchOAuthDiscoveryOrThrow } from './fetchOAuthDiscoveryOrThrow';
import { getAuthCallbackUrl, getAuthStartUrl } from './getAuthDialogUrls';
import { getAuthorizationCodeOrThrow } from './getAuthorizationCodeOrThrow';
import { getOAuthClientId } from './getOAuthClientId';
import { normalizeWorkspaceUrlOrThrow } from './normalizeWorkspaceUrlOrThrow';
import { forgetOAuthClientId } from './oauthClientCache';
import { openAuthorizationDialog } from './openAuthorizationDialog';
import { requestTokens } from './requestTokens';
import { writeStoredSession } from './sessionStore';

export const connectWorkspace = async (
  workspaceUrlInput: string,
): Promise<Session> => {
  const issuer = normalizeWorkspaceUrlOrThrow(workspaceUrlInput);
  const discovery = await fetchOAuthDiscoveryOrThrow(issuer);
  const redirectUri = getAuthCallbackUrl(window.location.origin);
  const clientId = await getOAuthClientId({ discovery, redirectUri });

  const codeVerifier = createRandomToken();
  const state = createRandomToken();
  const codeChallenge = await createCodeChallenge(codeVerifier);

  let session: Session;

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

    const code = getAuthorizationCodeOrThrow({
      response,
      expectedState: state,
      discovery,
    });

    session = await requestTokens({
      issuer,
      clientId,
      tokenEndpoint: discovery.token_endpoint,
      revocationEndpoint: discovery.revocation_endpoint ?? null,
      parameters: {
        grant_type: 'authorization_code',
        code,
        redirect_uri: redirectUri,
        code_verifier: codeVerifier,
      },
    });
  } catch (error) {
    // A deleted registration ends on Twenty's Not found page, indistinguishable from a closed dialog
    await forgetOAuthClientId(issuer).catch((forgetError: unknown) =>
      console.warn(
        doNotTranslate('Could not forget the OAuth client registration'),
        forgetError,
      ),
    );

    throw error;
  }

  await writeStoredSession(session);

  return session;
};
