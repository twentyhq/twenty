import { z } from 'zod';

export const sessionSchema = z.object({
  issuer: z.string().url(),
  clientId: z.string().min(1),
  tokenEndpoint: z.string().url(),
  accessToken: z.string().min(1),
  refreshToken: z.string().min(1),
  expiresAt: z.number(),
});
