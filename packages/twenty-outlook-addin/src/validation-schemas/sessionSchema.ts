import { z } from 'zod';

export const sessionSchema = z.object({
  issuer: z.string().url(),
  clientId: z.string().min(1),
  tokenEndpoint: z.string().url(),
  // Sessions stored before sign-out revoked tokens have no endpoint, so it defaults to none
  revocationEndpoint: z.string().url().nullable().default(null),
  accessToken: z.string().min(1),
  refreshToken: z.string().min(1),
  expiresAt: z.number(),
});
