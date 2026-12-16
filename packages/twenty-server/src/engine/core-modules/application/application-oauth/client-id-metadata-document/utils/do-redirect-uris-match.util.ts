import {
  getUrlSafely,
  isDefined,
  isLoopbackHostname,
} from 'twenty-shared/utils';

export const doRedirectUrisMatch = ({
  registeredRedirectUri,
  redirectUri,
}: {
  registeredRedirectUri: string;
  redirectUri: string;
}): boolean => {
  if (registeredRedirectUri === redirectUri) {
    return true;
  }

  const registeredUrl = getUrlSafely(registeredRedirectUri);
  const requestedUrl = getUrlSafely(redirectUri);

  if (
    !isDefined(registeredUrl) ||
    !isDefined(requestedUrl) ||
    registeredUrl.protocol !== 'http:' ||
    !isLoopbackHostname(registeredUrl.hostname)
  ) {
    return false;
  }

  return (
    requestedUrl.protocol === registeredUrl.protocol &&
    requestedUrl.hostname === registeredUrl.hostname &&
    requestedUrl.pathname === registeredUrl.pathname &&
    requestedUrl.search === registeredUrl.search
  );
};
