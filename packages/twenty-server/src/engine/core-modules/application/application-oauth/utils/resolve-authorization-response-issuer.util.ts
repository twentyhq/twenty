import { getUrlSafely, isDefined } from 'twenty-shared/utils';

// A resource's authorization server is published on the resource's own origin, so that origin is the issuer
// the client started from, even when a workspace domain redirect moved /authorize to another host.
export const resolveAuthorizationResponseIssuer = ({
  issuer,
  resource,
  requestBaseUrl,
}: {
  issuer?: string;
  resource?: string;
  requestBaseUrl: string;
}): string => {
  if (isDefined(issuer)) {
    return issuer;
  }

  const resourceOrigin = isDefined(resource)
    ? getUrlSafely(resource)?.origin
    : undefined;

  if (
    !isDefined(resourceOrigin) ||
    resourceOrigin === getUrlSafely(requestBaseUrl)?.origin
  ) {
    return requestBaseUrl;
  }

  return resourceOrigin;
};
