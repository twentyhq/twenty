import { createOneSamlIdentityProvider } from 'test/integration/metadata/suites/sso-identity-provider/utils/create-one-saml-identity-provider.util';
import { v4 as uuidv4 } from 'uuid';

type CreateSelfSignedSamlIdentityProviderArgs = {
  certificate: string;
  token?: string;
};

export const createSelfSignedSamlIdentityProvider = async ({
  certificate,
  token,
}: CreateSelfSignedSamlIdentityProviderArgs) => {
  const identityProviderId = uuidv4();

  await createOneSamlIdentityProvider({
    expectToFail: false,
    token,
    input: {
      id: identityProviderId,
      name: 'Self-signed SAML provider',
      issuer: `https://self-signed-idp.test/${identityProviderId}`,
      ssoURL: `https://self-signed-idp.test/${identityProviderId}/sso`,
      certificate,
    },
  });

  return identityProviderId;
};
