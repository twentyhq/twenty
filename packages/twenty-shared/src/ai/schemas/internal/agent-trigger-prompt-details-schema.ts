import { z } from 'zod';

import { agentTriggerRecordValuesSchema } from '@/ai/schemas/internal/agent-trigger-record-values-schema';

const recordValuesSchema = agentTriggerRecordValuesSchema.optional();

// null when the built-in assistant answers, in a conversation that subscribed
const agentIdSchema = z.string().nullable();

export const agentTriggerPromptDetailsSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('DATABASE_EVENT'),
    agentId: agentIdSchema,
    instructions: z.string().nullable(),
    eventName: z.string(),
    objectNameSingular: z.string(),
    records: z.array(
      z.object({
        objectNameSingular: z.string(),
        recordId: z.string(),
        displayName: z.string(),
        before: recordValuesSchema,
        after: recordValuesSchema,
        diff: recordValuesSchema,
      }),
    ),
  }),
  z.object({
    type: z.literal('CRON'),
    agentId: agentIdSchema,
    instructions: z.string().nullable(),
  }),
  z.object({
    type: z.literal('APP_EVENT'),
    agentId: agentIdSchema,
    instructions: z.string().nullable(),
    eventName: z.string(),
  }),
]);
