import { getAuthorizationUrlForSso } from 'test/integration/sso/utils/get-authorization-url-for-sso.util';
import { startOidcLogin } from 'test/integration/sso/utils/start-oidc-login.util';
import { isDefined } from 'twenty-shared/utils';

export type AuthorizeWithLocalOidcIssuerArgs = {
  identityProviderId: string;
  email: string;
  givenName?: string;
  familyName?: string;
  workspaceInviteHash?: string;
  workspacePersonalInviteToken?: string;
};

// Runs the OIDC login up to the issuer's redirect back, with the local issuer asserting the given email
export const authorizeWithLocalOidcIssuer = async ({
  identityProviderId,
  email,
  givenName,
  familyName,
  workspaceInviteHash,
  workspacePersonalInviteToken,
}: AuthorizeWithLocalOidcIssuerArgs) => {
  const { data } = await getAuthorizationUrlForSso({
    input: {
      identityProviderId,
      workspaceInviteHash,
      workspacePersonalInviteToken,
    },
  });

  const { authorizationUrl, sessionCookie } = await startOidcLogin(
    new URL(data.getAuthorizationUrlForSSO.authorizationURL),
  );

  authorizationUrl.searchParams.set('login_hint', email);

  if (isDefined(givenName)) {
    authorizationUrl.searchParams.set('given_name', givenName);
  }

  if (isDefined(familyName)) {
    authorizationUrl.searchParams.set('family_name', familyName);
  }

  const authorizeResponse = await fetch(authorizationUrl, {
    redirect: 'manual',
  });
  const location = authorizeResponse.headers.get('location');

  if (authorizeResponse.status !== 302 || !isDefined(location)) {
    throw new Error(
      `Local OIDC issuer did not redirect back (HTTP ${authorizeResponse.status})`,
    );
  }

  return { callbackUrl: new URL(location), sessionCookie };
};
