import { type SelfSignedSamlCredentials } from 'test/integration/saml-callback/utils/generate-self-signed-saml-credentials.util';
import {
  buildSamlCallbackUrl,
  signSamlResponse,
} from 'test/integration/saml-callback/utils/sign-saml-response.util';
import { completeSamlLogin } from 'test/integration/sso/utils/complete-saml-login.util';
import { getAuthorizationUrlForSso } from 'test/integration/sso/utils/get-authorization-url-for-sso.util';
import { startSamlLogin } from 'test/integration/sso/utils/start-saml-login.util';

type SignInWithSelfSignedSamlArgs = {
  identityProviderId: string;
  email: string;
  credentials: SelfSignedSamlCredentials;
  workspaceInviteHash?: string;
};

// Runs the real SAML login start so the callback gets the RelayState Twenty built, as an identity provider would echo it
export const signInWithSelfSignedSaml = async ({
  identityProviderId,
  email,
  credentials,
  workspaceInviteHash,
}: SignInWithSelfSignedSamlArgs) => {
  const { data } = await getAuthorizationUrlForSso({
    input: { identityProviderId, workspaceInviteHash },
  });

  const samlRequestUrl = await startSamlLogin(
    new URL(data.getAuthorizationUrlForSSO.authorizationURL),
  );

  return completeSamlLogin({
    callbackUrl: new URL(buildSamlCallbackUrl(identityProviderId)),
    samlResponse: signSamlResponse({
      identityProviderId,
      email,
      privateKeyPem: credentials.privateKeyPem,
      certificatePem: credentials.certificatePem,
    }),
    relayState: samlRequestUrl.searchParams.get('RelayState') ?? undefined,
  });
};
