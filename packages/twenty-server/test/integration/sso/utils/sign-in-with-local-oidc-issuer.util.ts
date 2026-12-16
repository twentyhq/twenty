import {
  type AuthorizeWithLocalOidcIssuerArgs,
  authorizeWithLocalOidcIssuer,
} from 'test/integration/sso/utils/authorize-with-local-oidc-issuer.util';
import { completeOidcLogin } from 'test/integration/sso/utils/complete-oidc-login.util';

// Drives the real OIDC login and callback, with the local issuer asserting the given email
export const signInWithLocalOidcIssuer = async (
  args: AuthorizeWithLocalOidcIssuerArgs,
) => completeOidcLogin(await authorizeWithLocalOidcIssuer(args));
