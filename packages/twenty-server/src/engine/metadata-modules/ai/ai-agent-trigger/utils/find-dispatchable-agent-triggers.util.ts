import { getAgentTriggerUniversalIdentifier } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { type DispatchableTrigger } from 'src/engine/core-modules/trigger/types/dispatchable-trigger.type';
import { type AgentTriggerTarget } from 'src/engine/core-modules/trigger/types/trigger-target.type';
import { fromFlatTriggerToDispatchableTrigger } from 'src/engine/core-modules/trigger/utils/from-flat-trigger-to-dispatchable-trigger.util';
import { type FlatAgentMaps } from 'src/engine/metadata-modules/flat-agent/types/flat-agent-maps.type';
import { resolveEffectiveAgent } from 'src/engine/metadata-modules/flat-agent/utils/resolve-effective-agent.util';
import { type FlatTriggerMaps } from 'src/engine/metadata-modules/flat-trigger/types/flat-trigger-maps.type';

// TODO: a row's identifier hashes the id its agent gives the trigger, so that id is still read from
// the agent. Once runs and keys are built on the row's identifier, the row alone is enough
export const findDispatchableAgentTriggers = ({
  flatTriggerMaps,
  flatAgentMaps,
}: {
  flatTriggerMaps: Pick<FlatTriggerMaps, 'byUniversalIdentifier'>;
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
