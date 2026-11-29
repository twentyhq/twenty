import { type SelfSignedSamlCredentials } from 'test/integration/saml-callback/utils/generate-self-signed-saml-credentials.util';
import { createLocalOidcIdentityProvider } from 'test/integration/sso/utils/create-local-oidc-identity-provider.util';
import { createSelfSignedSamlIdentityProvider } from 'test/integration/sso/utils/create-self-signed-saml-identity-provider.util';
import { signInWithLocalOidcIssuer } from 'test/integration/sso/utils/sign-in-with-local-oidc-issuer.util';
import { signInWithSelfSignedSaml } from 'test/integration/sso/utils/sign-in-with-self-signed-saml.util';
import { type LocalOidcIssuer } from 'test/integration/sso/utils/start-local-oidc-issuer.util';
import { ConnectedAccountProvider } from 'twenty-shared/types';

type LocalSsoSignInArgs = {
  identityProviderId: string;
  email: string;
  givenName?: string;
  familyName?: string;
  workspaceInviteHash?: string;
};

export type LocalSsoTestProtocol = {
  protocol: 'OIDC' | 'SAML';
  connectedAccountProvider: ConnectedAccountProvider;
  createIdentityProvider: (args?: { token?: string }) => Promise<string>;
  signIn: (args: LocalSsoSignInArgs) => Promise<URL>;
};

type BuildLocalSsoTestProtocolsArgs = {
  // The issuer only starts in beforeAll, after describe.each has read the protocols
  getLocalOidcIssuer: () => LocalOidcIssuer;
  samlCredentials: SelfSignedSamlCredentials;
};

// OIDC against the local issuer and SAML with self-signed responses, so the cases need no external identity provider
export const buildLocalSsoTestProtocols = ({
  getLocalOidcIssuer,
  samlCredentials,
}: BuildLocalSsoTestProtocolsArgs): LocalSsoTestProtocol[] => [
  {
    protocol: 'OIDC',
    connectedAccountProvider: ConnectedAccountProvider.OIDC,
    createIdentityProvider: ({ token } = {}) =>
      createLocalOidcIdentityProvider({
        issuerUrl: getLocalOidcIssuer().issuerUrl,
        token,
      }),
    signIn: signInWithLocalOidcIssuer,
  },
  {
    protocol: 'SAML',
    connectedAccountProvider: ConnectedAccountProvider.SAML,
    createIdentityProvider: ({ token } = {}) =>
      createSelfSignedSamlIdentityProvider({
        certificate: samlCredentials.certificateBody,
        token,
      }),
    signIn: ({ identityProviderId, email, workspaceInviteHash }) =>
      signInWithSelfSignedSaml({
        identityProviderId,
        email,
        workspaceInviteHash,
        credentials: samlCredentials,
      }),
  },
];
