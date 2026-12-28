import { agentTriggerSchema } from 'twenty-shared/application';

export const removeCoreAgentTrigger = ({
  triggers,
  triggerId,
}: {
  triggers: unknown[];
  triggerId: string;
}): unknown[] =>
  triggers.filter((trigger) => {
    const parsedTrigger = agentTriggerSchema.safeParse(trigger);

    return !parsedTrigger.success || parsedTrigger.data.id !== triggerId;
  });
