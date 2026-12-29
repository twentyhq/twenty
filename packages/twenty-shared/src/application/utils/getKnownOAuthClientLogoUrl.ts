import { KNOWN_OAUTH_CLIENT_LOGOS } from '@/application/constants/KnownOAuthClientLogos';
import { getUrlSafely } from '@/utils/getUrlSafely';
import { isDefined } from '@/utils/validation/isDefined';

export const getKnownOAuthClientLogoUrl = (redirectUri: string) => {
  const redirectUrl = getUrlSafely(redirectUri);

  // Any local app can claim a custom scheme, whatever host follows it
  if (redirectUrl?.protocol !== 'https:') {
    return undefined;
  }

  const logoFileName = Object.prototype.hasOwnProperty.call(
    KNOWN_OAUTH_CLIENT_LOGOS,
    redirectUrl.host,
  )
    ? KNOWN_OAUTH_CLIENT_LOGOS[redirectUrl.host]
    : undefined;

  return isDefined(logoFileName)
    ? `/images/oauth-clients/${logoFileName}`
    : undefined;
};
