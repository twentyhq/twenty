export const buildPasswordSignInRateLimitKey = (email: string): string =>
  `password-sign-in:${email.toLowerCase()}`;
