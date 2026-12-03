import { isNonEmptyString } from '@sniptt/guards';
import { getUrlSafely, isDefined } from 'twenty-shared/utils';

// RFC 9207: a response must only name an issuer this server publishes, or a client could be told a code came from another server
export const isOAuthIssuerServedByOrigins = ({
  issuer,
  origins,
}: {
  issuer: string;
  origins: string[];
}): boolean => {
  const issuerUrl = getUrlSafely(issuer);

  if (
    !isDefined(issuerUrl) ||
    issuerUrl.pathname !== '/' ||
    isNonEmptyString(issuerUrl.search) ||
    isNonEmptyString(issuerUrl.hash) ||
    isNonEmptyString(issuerUrl.username) ||
    isNonEmptyString(issuerUrl.password)
  ) {
    return false;
  }

  return origins.some(
    (origin) => getUrlSafely(origin)?.origin === issuerUrl.origin,
  );
};
