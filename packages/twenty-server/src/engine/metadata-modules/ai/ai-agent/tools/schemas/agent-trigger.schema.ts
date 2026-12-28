import {
  AGENT_TRIGGER_LIMITS,
  agentCronTriggerSchema,
  agentDatabaseEventTriggerSchema,
} from 'twenty-shared/application';
import { z } from 'zod';

const { id, isActive, instructions } = agentDatabaseEventTriggerSchema.shape;

// toAgentTriggers fills these in, so the model may leave them out
const agentTriggerInputFields = {
  id: id
    .optional()
    .describe(
      'Id of an existing trigger, as returned by list_agents. Pass it to keep that trigger when updating; omit it for a new trigger.',
    ),
  isActive: isActive
    .optional()
    .describe('Whether the trigger starts runs. Defaults to true.'),
  instructions: instructions.optional(),
};

export const agentTriggersSchema = z
  .array(
    z.discriminatedUnion('type', [
      agentDatabaseEventTriggerSchema.extend(agentTriggerInputFields),
      agentCronTriggerSchema.extend(agentTriggerInputFields),
    ]),
  )
  .max(AGENT_TRIGGER_LIMITS.MAX_TRIGGERS_PER_AGENT)
  .describe(
    'What wakes the agent up on its own. DATABASE_EVENT runs it when records change, with the changed records as input. CRON runs it on a schedule.',
  );

export type AgentTriggerInput = z.infer<typeof agentTriggersSchema>[number];
