import { parseCoreAgentTriggers } from '@/object-core/agents/utils/parseCoreAgentTriggers';

export const getCoreAgentTriggerCondition = ({
  triggers,
  triggerId,
}: {
  triggers: unknown[];
  triggerId: string;
}): string | undefined => {
  const trigger = parseCoreAgentTriggers(triggers).find(
    ({ id }) => id === triggerId,
  );

  return trigger?.type === 'DATABASE_EVENT'
    ? (trigger.settings.condition ?? '')
    : undefined;
};
