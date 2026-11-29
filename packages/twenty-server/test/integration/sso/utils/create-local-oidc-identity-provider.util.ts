import { createOneOidcIdentityProvider } from 'test/integration/metadata/suites/sso-identity-provider/utils/create-one-oidc-identity-provider.util';
import { type LocalOidcIssuer } from 'test/integration/sso/utils/start-local-oidc-issuer.util';

type CreateLocalOidcIdentityProviderArgs = {
  localOidcIssuer: LocalOidcIssuer;
  token?: string;
};

export const createLocalOidcIdentityProvider = async ({
  localOidcIssuer,
  token,
}: CreateLocalOidcIdentityProviderArgs) => {
  const { data } = await createOneOidcIdentityProvider({
    expectToFail: false,
    token,
    input: {
      name: 'Local OIDC issuer',
      issuer: localOidcIssuer.issuerUrl,
      clientID: 'local-oidc-client',
      clientSecret: 'local-oidc-client-secret',
    },
  });

  return data.createOIDCIdentityProvider.id;
};
