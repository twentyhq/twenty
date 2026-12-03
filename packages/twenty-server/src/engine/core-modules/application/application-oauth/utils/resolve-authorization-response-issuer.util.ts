import { getUrlSafely, isDefined } from 'twenty-shared/utils';

// The client discovered its issuer on the resource's origin, which a workspace domain redirect does not change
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
