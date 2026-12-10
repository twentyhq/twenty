import { OAUTH_REDIRECT_URI_ALLOWED_CUSTOM_SCHEMES } from 'twenty-shared/constants';

import { isLoopbackHostname } from 'src/engine/core-modules/auth/utils/is-loopback-hostname.util';

// RFC 6749 redirect URI validation: must be absolute, HTTPS (except localhost), no fragments
export const validateRedirectUri = (
  uri: string,
): { valid: true; parsed: URL } | { valid: false; reason: string } => {
  let parsed: URL;

  try {
    parsed = new URL(uri);
  } catch {
    return { valid: false, reason: `Invalid redirect URI: ${uri}` };
  }

  const isLoopbackHttp =
    isLoopbackHostname(parsed.hostname) &&
    (parsed.protocol === 'http:' || parsed.protocol === 'https:');
  const isAllowedCustomScheme =
    OAUTH_REDIRECT_URI_ALLOWED_CUSTOM_SCHEMES.includes(parsed.protocol);

  if (
    parsed.protocol !== 'https:' &&
    !isLoopbackHttp &&
    !isAllowedCustomScheme
  ) {
    return {
      valid: false,
      reason: `Redirect URIs must use HTTPS (except localhost) or an allowed custom scheme: ${uri}`,
    };
  }

  if (parsed.hash) {
    return {
      valid: false,
      reason: `Redirect URIs must not contain fragments: ${uri}`,
    };
  }

  return { valid: true, parsed };
};
