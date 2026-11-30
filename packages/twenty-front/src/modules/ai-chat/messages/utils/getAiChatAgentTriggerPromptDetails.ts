import {
  type AgentTriggerPromptDetails,
  type ExtendedUIMessage,
} from 'twenty-shared/ai';
import { z } from 'zod';

const jsonRecordSchema = z.record(z.string(), z.json()).optional();

const agentTriggerPromptDetailsSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('DATABASE_EVENT'),
    agentId: z.string(),
    instructions: z.string().nullable(),
    eventName: z.string(),
    objectNameSingular: z.string(),
    records: z.array(
      z.object({
        objectNameSingular: z.string(),
        recordId: z.string(),
        displayName: z.string(),
        before: jsonRecordSchema,
        after: jsonRecordSchema,
        diff: jsonRecordSchema,
      }),
    ),
  }),
  z.object({
    type: z.literal('CRON'),
    agentId: z.string(),
    instructions: z.string().nullable(),
  }),
]);

export const getAiChatAgentTriggerPromptDetails = (
  message: Pick<ExtendedUIMessage, 'parts'>,
): AgentTriggerPromptDetails | undefined => {
  for (const part of message.parts) {
    if (part.type !== 'text') {
      continue;
    }

    const parsed = agentTriggerPromptDetailsSchema.safeParse(
      part.providerMetadata?.twenty?.agentTrigger,
    );

    if (parsed.success) {
      return parsed.data;
    }
  }

  return undefined;
};
