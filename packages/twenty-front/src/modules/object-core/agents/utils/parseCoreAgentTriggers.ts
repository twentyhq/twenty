import {
  type AgentTrigger,
  agentTriggerSchema,
} from 'twenty-shared/application';

export const parseCoreAgentTriggers = (triggers: unknown[]): AgentTrigger[] =>
  triggers.flatMap((trigger) => {
    const parsedTrigger = agentTriggerSchema.safeParse(trigger);

    return parsedTrigger.success ? [parsedTrigger.data] : [];
  });
