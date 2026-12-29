import { KNOWN_OAUTH_CLIENT_LOGOS } from '@/application/constants/KnownOAuthClientLogos';
import { isDefined } from '@/utils/validation/isDefined';

export const getKnownOAuthClientLogoUrl = (
  redirectHost: string | undefined,
) => {
  const logoFileName =
    isDefined(redirectHost) &&
    Object.prototype.hasOwnProperty.call(KNOWN_OAUTH_CLIENT_LOGOS, redirectHost)
      ? KNOWN_OAUTH_CLIENT_LOGOS[redirectHost]
      : undefined;

  return isDefined(logoFileName)
    ? `/images/oauth-clients/${logoFileName}`
    : undefined;
};
