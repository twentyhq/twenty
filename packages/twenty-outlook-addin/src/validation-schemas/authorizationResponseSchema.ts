import { z } from 'zod';

// The dialog relays whatever its page posts, so the shape is checked before it is trusted
export const authorizationResponseSchema = z.object({
  code: z.string().nullable(),
  state: z.string().nullable(),
  issuer: z.string().nullable(),
  error: z.string().nullable(),
});
