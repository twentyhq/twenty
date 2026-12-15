import { createOneOidcIdentityProvider } from 'test/integration/metadata/suites/sso-identity-provider/utils/create-one-oidc-identity-provider.util';

type CreateLocalOidcIdentityProviderArgs = {
  issuerUrl: string;
  token?: string;
};

export const createLocalOidcIdentityProvider = async ({
  issuerUrl,
  token,
}: CreateLocalOidcIdentityProviderArgs) => {
  const { data } = await createOneOidcIdentityProvider({
    expectToFail: false,
    token,
    input: {
      name: 'Local OIDC issuer',
      issuer: issuerUrl,
      clientID: 'local-oidc-client',
      clientSecret: 'local-oidc-client-secret',
    },
  });

  return data.createOIDCIdentityProvider.id;
};
