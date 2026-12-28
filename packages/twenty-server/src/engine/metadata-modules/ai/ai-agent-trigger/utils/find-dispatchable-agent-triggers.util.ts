import { getAgentTriggerUniversalIdentifier } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { type DispatchableTrigger } from 'src/engine/core-modules/trigger/types/dispatchable-trigger.type';
import { type AgentTriggerTarget } from 'src/engine/core-modules/trigger/types/trigger-target.type';
import { fromFlatTriggerToDispatchableTrigger } from 'src/engine/core-modules/trigger/utils/from-flat-trigger-to-dispatchable-trigger.util';
import { type FlatAgentMaps } from 'src/engine/metadata-modules/flat-agent/types/flat-agent-maps.type';
import { resolveEffectiveAgent } from 'src/engine/metadata-modules/flat-agent/utils/resolve-effective-agent.util';
import { type FlatTrigger } from 'src/engine/metadata-modules/flat-trigger/types/flat-trigger.type';

// TODO(@FelixMalfait): read the row alone once runs and keys are built on its identifier, not on the id its agent gives the trigger
export const findDispatchableAgentTriggers = ({
  flatTriggerMaps,
  flatAgentMaps,
}: {
  flatTriggerMaps: {
    byUniversalIdentifier: Partial<
      Record<
        string,
        Parameters<
          typeof fromFlatTriggerToDispatchableTrigger
        >[0]['flatTrigger'] &
          Pick<FlatTrigger, 'agentId'>
      >
    >;
  };
  flatAgentMaps: Pick<FlatAgentMaps, 'byUniversalIdentifier'>;
}): DispatchableTrigger<AgentTriggerTarget>[] =>
  Object.values(flatAgentMaps.byUniversalIdentifier)
    .filter(isDefined)
    .map((flatAgent) => resolveEffectiveAgent(flatAgent))
    .filter(
      (flatAgent) => flatAgent.isActive && !isDefined(flatAgent.deletedAt),
    )
    .flatMap((flatAgent) =>
      flatAgent.triggers.flatMap(({ id: agentTriggerId }) => {
        const flatTrigger =
          flatTriggerMaps.byUniversalIdentifier[
            getAgentTriggerUniversalIdentifier({
              applicationUniversalIdentifier:
                flatAgent.applicationUniversalIdentifier,
              agentUniversalIdentifier: flatAgent.universalIdentifier,
              agentTriggerId,
            })
          ];

        if (!isDefined(flatTrigger) || flatTrigger.agentId !== flatAgent.id) {
          return [];
        }

        return (
          fromFlatTriggerToDispatchableTrigger({
            flatTrigger,
            target: {
              type: 'AGENT' as const,
              agentId: flatAgent.id,
              agentTriggerId,
            },
          }) ?? []
        );
      }),
    );
