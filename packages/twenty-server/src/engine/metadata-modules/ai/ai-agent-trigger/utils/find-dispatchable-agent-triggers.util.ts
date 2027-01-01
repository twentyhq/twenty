import { isDefined } from 'twenty-shared/utils';

import { type DispatchableTrigger } from 'src/engine/core-modules/trigger/types/dispatchable-trigger.type';
import { type AgentTriggerTarget } from 'src/engine/core-modules/trigger/types/trigger-target.type';
import { fromFlatTriggerToDispatchableTrigger } from 'src/engine/core-modules/trigger/utils/from-flat-trigger-to-dispatchable-trigger.util';
import { type FlatAgentMaps } from 'src/engine/metadata-modules/flat-agent/types/flat-agent-maps.type';
import { resolveEffectiveAgent } from 'src/engine/metadata-modules/flat-agent/utils/resolve-effective-agent.util';
import { type FlatTriggerMaps } from 'src/engine/metadata-modules/flat-trigger/types/flat-trigger-maps.type';

export const findDispatchableAgentTriggers = ({
  flatTriggerMaps,
  flatAgentMaps,
}: {
  flatTriggerMaps: Pick<FlatTriggerMaps, 'byUniversalIdentifier'>;
  flatAgentMaps: Pick<FlatAgentMaps, 'byUniversalIdentifier'>;
}): DispatchableTrigger<AgentTriggerTarget>[] => {
  const runnableAgentIds = new Set(
    Object.values(flatAgentMaps.byUniversalIdentifier)
      .filter(isDefined)
      .map((flatAgent) => resolveEffectiveAgent(flatAgent))
      .filter(({ isActive, deletedAt }) => isActive && !isDefined(deletedAt))
      .map(({ id }) => id),
  );

  return Object.values(flatTriggerMaps.byUniversalIdentifier)
    .filter(isDefined)
    .flatMap((flatTrigger) => {
      const { agentId } = flatTrigger;

      if (!isDefined(agentId) || !runnableAgentIds.has(agentId)) {
        return [];
      }

      return (
        fromFlatTriggerToDispatchableTrigger({
          flatTrigger,
          target: { type: 'AGENT' as const, agentId },
        }) ?? []
      );
    });
};
