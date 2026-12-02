import { isDefined } from 'twenty-shared/utils';

const BASIC_SCHEME_PREFIX = 'basic ';

// Clients send the token as the password of Basic proxy credentials.
export const getProxyAuthorizationToken = (
  proxyAuthorization: string | undefined,
): string | null => {
  if (
    !isDefined(proxyAuthorization) ||
    !proxyAuthorization.toLowerCase().startsWith(BASIC_SCHEME_PREFIX)
  ) {
    return null;
  }

  const credentials = Buffer.from(
    proxyAuthorization.slice(BASIC_SCHEME_PREFIX.length).trim(),
    'base64',
  ).toString();
  const passwordSeparatorIndex = credentials.indexOf(':');

  return passwordSeparatorIndex === -1
    ? null
    : credentials.slice(passwordSeparatorIndex + 1);
};
