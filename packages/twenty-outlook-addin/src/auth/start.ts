import { isDefined } from 'twenty-shared/utils';
import { i18n } from '../shared/i18n';
import { buildAuthorizationUrl } from '../utils/buildAuthorizationUrl';
import { fetchOAuthDiscoveryOrThrow } from '../utils/fetchOAuthDiscoveryOrThrow';
import { getAuthCallbackUrl } from '../utils/getAuthDialogUrls';
import { normalizeWorkspaceUrlOrThrow } from '../utils/normalizeWorkspaceUrlOrThrow';

// Office dialogs must open on the add-in's own domain, so this page hops to the workspace's authorize URL.
const startAuthorizationOrThrow = async () => {
  const parameters = new URLSearchParams(window.location.search);
  const clientId = parameters.get('clientId');
  const codeChallenge = parameters.get('codeChallenge');
  const state = parameters.get('state');

  if (!isDefined(clientId) || !isDefined(codeChallenge) || !isDefined(state)) {
    throw new Error(i18n._('The sign-in link is incomplete.'));
  }

  const issuer = normalizeWorkspaceUrlOrThrow(parameters.get('issuer') ?? '');
  const discovery = await fetchOAuthDiscoveryOrThrow(issuer);

  window.location.replace(
    buildAuthorizationUrl({
      authorizationEndpoint: discovery.authorization_endpoint,
      clientId,
      redirectUri: getAuthCallbackUrl(window.location.origin),
      codeChallenge,
      state,
    }),
  );
};

startAuthorizationOrThrow().catch((error: unknown) => {
  document.body.textContent =
    error instanceof Error ? error.message : i18n._('Sign-in failed.');
});
