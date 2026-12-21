export const PASSWORD_SIGN_IN_RATE_LIMIT = {
  perEmailAndIpLimit: 10,
  perEmailLimit: 100,
  perIpLimit: 50,
  windowMs: 15 * 60 * 1000,
} as const;
