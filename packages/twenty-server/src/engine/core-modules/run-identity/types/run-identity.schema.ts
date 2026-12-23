import { type AiRunScope } from 'twenty-shared/ai';
import { isPlainObject } from 'twenty-shared/utils';
import { z } from 'zod';

const runAuthoritySchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('workspaceMember'),
    workspaceMemberId: z.string(),
  }),
  z.object({ type: z.literal('apiKey'), apiKeyId: z.string() }),
  z.object({ type: z.literal('workflow'), workflowId: z.string() }),
  z.object({ type: z.literal('application') }),
]);

const runLimitSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('agent'), agentId: z.string() }),
  z.object({ type: z.literal('application'), applicationId: z.string() }),
  z.object({
    type: z.literal('scope'),
    scope: z.custom<AiRunScope>(isPlainObject),
  }),
]);

// References only: roles are resolved again each time, so revoked access applies to runs already started
export const runIdentitySchema = z.object({
  authority: runAuthoritySchema,
  limits: z.array(runLimitSchema),
});

export type RunAuthority = z.infer<typeof runAuthoritySchema>;

export type RunLimit = z.infer<typeof runLimitSchema>;

export type RunIdentity = z.infer<typeof runIdentitySchema>;
