import { z } from 'zod';

export const ListConnectedAccountsToolInputZodSchema = z.object({
  handle: z
    .string()
    .describe(
      'Optional email handle to match against the connected account handle or aliases. Case-insensitive.',
    )
    .optional(),
});
