import {
  type AgentTrigger,
  agentTriggerSchema,
} from 'twenty-shared/application';

export const replaceCoreAgentTrigger = ({
  triggers,
  nextTrigger,
}: {
  triggers: unknown[];
  nextTrigger: AgentTrigger;
}): unknown[] =>
  triggers.map((trigger) => {
    const parsedTrigger = agentTriggerSchema.safeParse(trigger);

    return parsedTrigger.success && parsedTrigger.data.id === nextTrigger.id
      ? nextTrigger
      : trigger;
  });
