import { z } from 'zod';

export const FindConnectedAccountsToolInputZodSchema = z.strictObject({
  handle: z
    .string()
    .describe(
      'Optional email handle to match against the connected account handle or aliases. Case-insensitive.',
    )
    .optional(),
});
