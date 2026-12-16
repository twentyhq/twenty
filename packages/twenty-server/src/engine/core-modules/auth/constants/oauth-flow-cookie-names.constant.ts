export const OAUTH_FLOW_COOKIE_NAMES = {
  appConnection: 'twenty-app-connection-flow',
  signIn: 'twenty-sign-in-flow',
} as const;
// __Host- forces Secure, Path=/ and no Domain, so a sibling subdomain cannot plant a nonce.
export const OAUTH_FLOW_SECURE_COOKIE_PREFIX = '__Host-';
