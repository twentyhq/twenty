import { type AiRunScope } from 'twenty-shared/ai';
import { isPlainObject } from 'twenty-shared/utils';
import { z } from 'zod';

// Only narrows what an identity can reach, and never says who is acting.
// References only: roles are resolved each time, so revoked access applies to tokens and runs already issued
export const accessLimitSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('agent'), agentId: z.string() }),
  z.object({ type: z.literal('application'), applicationId: z.string() }),
  z.object({ type: z.literal('apiKey'), apiKeyId: z.string() }),
  z.object({ type: z.literal('workflow'), workflowId: z.string() }),
  z.object({
    type: z.literal('scope'),
    scope: z.custom<AiRunScope>(isPlainObject),
  }),
]);

export type AccessLimit = z.infer<typeof accessLimitSchema>;
