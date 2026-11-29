import { createOneOidcIdentityProvider } from 'test/integration/metadata/suites/sso-identity-provider/utils/create-one-oidc-identity-provider.util';
import { createOneSamlIdentityProvider } from 'test/integration/metadata/suites/sso-identity-provider/utils/create-one-saml-identity-provider.util';
import { type SelfSignedSamlCredentials } from 'test/integration/saml-callback/utils/generate-self-signed-saml-credentials.util';
import { postSelfSignedSamlAssertion } from 'test/integration/saml-callback/utils/post-self-signed-saml-assertion.util';
import { signInWithLocalOidcIssuer } from 'test/integration/sso/utils/sign-in-with-local-oidc-issuer.util';
import { type LocalOidcIssuer } from 'test/integration/sso/utils/start-local-oidc-issuer.util';
import { ConnectedAccountProvider } from 'twenty-shared/types';
import { v4 as uuidv4 } from 'uuid';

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
    createIdentityProvider: async ({ token } = {}) => {
      const { data } = await createOneOidcIdentityProvider({
        expectToFail: false,
        token,
        input: {
          name: 'Local OIDC issuer',
          issuer: getLocalOidcIssuer().issuerUrl,
          clientID: 'local-oidc-client',
          clientSecret: 'local-oidc-client-secret',
        },
      });

      return data.createOIDCIdentityProvider.id;
    },
    signIn: signInWithLocalOidcIssuer,
  },
  {
    protocol: 'SAML',
    connectedAccountProvider: ConnectedAccountProvider.SAML,
    createIdentityProvider: async ({ token } = {}) => {
      const identityProviderId = uuidv4();

      await createOneSamlIdentityProvider({
        expectToFail: false,
        token,
        input: {
          id: identityProviderId,
          name: 'Self-signed SAML provider',
          issuer: `https://self-signed-idp.test/${identityProviderId}`,
          ssoURL: `https://self-signed-idp.test/${identityProviderId}/sso`,
          certificate: samlCredentials.certificateBody,
        },
      });

      return identityProviderId;
    },
    signIn: ({ identityProviderId, email, workspaceInviteHash }) =>
      postSelfSignedSamlAssertion({
        identityProviderId,
        email,
        workspaceInviteHash,
        credentials: samlCredentials,
      }),
  },
];
