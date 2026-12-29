import { z } from 'zod';

import { type AgentTrigger } from '@/application/agentTriggerType';
import { AGENT_TRIGGER_CONVERSATION_SCOPES } from '@/application/constants/AgentTriggerConversationScopes';
import { AGENT_TRIGGER_EVENT_NAME_PATTERN } from '@/application/constants/AgentTriggerEventNamePattern';
import { AGENT_TRIGGER_LIMITS } from '@/application/constants/AgentTriggerLimits';
import { isValidCronPattern } from '@/application/utils/isValidCronPattern';
import { isDefined } from '@/utils/validation/isDefined';
import { isValidUuid } from '@/utils/validation/isValidUuid';

// z.uuid() alone lets the nil and max UUIDs through
const uuidSchema = z.uuid({ abort: true }).refine(isValidUuid);

const agentTriggerBaseSchema = z.object({
  id: uuidSchema,
  isActive: z.boolean(),
  instructions: z
    .string()
    .max(AGENT_TRIGGER_LIMITS.MAX_INSTRUCTIONS_LENGTH)
    .nullable()
    .describe(
      "What the agent should do when this trigger fires, on top of its prompt (e.g. 'Post a summary of the new deal in a note on the company').",
    ),
  conversation: z
    .object({ scope: z.enum(AGENT_TRIGGER_CONVERSATION_SCOPES) })
    .optional()
    .describe(
      'Where the runs of this trigger write. RUN (default): a new conversation each time it fires. TRIGGER: every run continues the same conversation, so the agent sees what it did on earlier firings.',
    ),
});

export const agentDatabaseEventTriggerSchema = agentTriggerBaseSchema.extend({
  type: z.literal('DATABASE_EVENT'),
  settings: z
    .object({
      eventName: z
        .string()
        .regex(AGENT_TRIGGER_EVENT_NAME_PATTERN)
        .describe(
          "'<objectNameSingular>.<action>' where action is created, updated, deleted, destroyed, restored or upserted (e.g. 'opportunity.created'). Wildcards are not allowed.",
        ),
      updatedFields: z
        .array(z.string().min(1, { abort: true }))
        .optional()
        .describe(
          "Only for '.updated' and '.upserted' events: field names that must change for the trigger to fire. A relation to one record is named by its id field (e.g. 'companyId').",
        ),
      condition: z
        .string()
        .optional()
        .describe(
          "Rule expression the record must meet for the trigger to fire, using the object's field names (e.g. \"stage == 'CUSTOMER' and previous.stage != 'CUSTOMER'\"). previous.<field> reads the value before an update. A relation to one record reads its target's fields, as in a validation rule (company.id, company.employees > 100); previous.<field> only covers the record's own fields.",
        ),
      batchMode: z
        .boolean()
        .optional()
        .describe(
          'When true, events fired close together are grouped into a single run.',
        ),
    })
    .refine(
      ({ eventName, updatedFields }) =>
        !isDefined(updatedFields) ||
        eventName.endsWith('.updated') ||
        eventName.endsWith('.upserted'),
      {
        path: ['updatedFields'],
        error:
          "updatedFields only applies to '.updated' and '.upserted' events",
      },
    ),
});

export const agentCronTriggerSchema = agentTriggerBaseSchema.extend({
  type: z.literal('CRON'),
  settings: z.object({
    pattern: z
      .string()
      .min(1, { abort: true })
      .refine(isValidCronPattern, { error: 'Invalid cron pattern' })
      .describe(
        "Standard 5-field cron pattern (e.g. '0 9 * * 1' for every Monday at 9:00).",
      ),
  }),
});

export const agentAppEventTriggerSchema = agentTriggerBaseSchema.extend({
  type: z.literal('APP_EVENT'),
  settings: z.object({ eventUniversalIdentifier: uuidSchema }),
});

// AgentTrigger also carries conditionTree (server-derived) and spreadMs (logic functions only): neither is client input
export const agentTriggerSchema = z.discriminatedUnion('type', [
  agentDatabaseEventTriggerSchema,
  agentCronTriggerSchema,
  agentAppEventTriggerSchema,
]) satisfies z.ZodType<AgentTrigger>;

export const agentTriggersSchema = z
  .array(agentTriggerSchema)
  .max(AGENT_TRIGGER_LIMITS.MAX_TRIGGERS_PER_AGENT)
  .refine(
    (triggers) =>
      new Set(triggers.map(({ id }) => id)).size === triggers.length,
    { error: 'Trigger ids must be unique' },
  );
