import { z } from 'zod';

import { accessLimitSchema } from 'src/engine/core-modules/auth/types/access-limit.schema';

const runAuthoritySchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('workspaceMember'),
    workspaceMemberId: z.string(),
  }),
  z.object({ type: z.literal('apiKey'), apiKeyId: z.string() }),
  z.object({ type: z.literal('workflow'), workflowId: z.string() }),
  z.object({ type: z.literal('application') }),
]);

export const runIdentitySchema = z.object({
  authority: runAuthoritySchema,
  limits: z.array(accessLimitSchema),
});

export type RunAuthority = z.infer<typeof runAuthoritySchema>;

export type RunIdentity = z.infer<typeof runIdentitySchema>;
