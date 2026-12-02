import { z } from 'zod';

export const accessTokenPayloadSchema = z.object({
  applicationId: z.string().min(1),
});
