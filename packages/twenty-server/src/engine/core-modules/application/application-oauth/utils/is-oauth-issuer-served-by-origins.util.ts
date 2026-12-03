import { getUrlSafely } from 'twenty-shared/utils';

// RFC 9207: a response must only name an issuer this server publishes, or a client could be told a code came from another server
export const isOAuthIssuerServedByOrigins = ({
  issuer,
  origins,
}: {
  issuer: string;
  origins: string[];
}): boolean => {
  // `iss` is compared to the published issuer as a string, so only its canonical origin form is accepted
  if (getUrlSafely(issuer)?.origin !== issuer) {
    return false;
  }

  return origins.some((origin) => getUrlSafely(origin)?.origin === issuer);
};
