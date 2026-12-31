import {
  AGENT_TRIGGER_CONVERSATION_SCOPES,
  AGENT_TRIGGER_LIMITS,
} from 'twenty-shared/application';
import { z } from 'zod';

export const agentTriggerRunSchema = z.strictObject({
  instructions: z
    .string()
    .max(AGENT_TRIGGER_LIMITS.MAX_INSTRUCTIONS_LENGTH)
    .nullable()
    .optional()
    .describe(
      "What the agent should do when this trigger fires, on top of its prompt (e.g. 'Post a summary of the new deal in a note on the company').",
    ),
  conversation: z
    .strictObject({ scope: z.enum(AGENT_TRIGGER_CONVERSATION_SCOPES) })
    .optional()
    .describe(
      'Where the runs of this trigger write. RUN (default): a new conversation each time it fires. TRIGGER: every run continues the same conversation, so the agent sees what it did on earlier firings.',
    ),
});
