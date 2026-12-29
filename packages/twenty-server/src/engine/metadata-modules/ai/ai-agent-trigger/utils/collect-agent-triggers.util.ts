import { isDefined } from 'twenty-shared/utils';

import { type DispatchableTrigger } from 'src/engine/core-modules/trigger/types/dispatchable-trigger.type';
import { type AgentTriggerTarget } from 'src/engine/core-modules/trigger/types/trigger-target.type';
import { type FlatAgentMaps } from 'src/engine/metadata-modules/flat-agent/types/flat-agent-maps.type';
import { resolveEffectiveAgent } from 'src/engine/metadata-modules/flat-agent/utils/resolve-effective-agent.util';

// TODO(@FelixMalfait): remove in 2.78 with the trigger rows fence
export const collectAgentTriggers = (
  flatAgentMaps: Pick<FlatAgentMaps, 'byUniversalIdentifier'>,
): DispatchableTrigger<AgentTriggerTarget>[] =>
  Object.values(flatAgentMaps.byUniversalIdentifier)
    .filter(isDefined)
    .map((flatAgent) => resolveEffectiveAgent(flatAgent))
    .filter((flatAgent) => flatAgent.isActive)
    .flatMap((flatAgent) =>
      flatAgent.triggers
        .filter((agentTrigger) => agentTrigger.isActive)
        .map((agentTrigger) => {
          const base = {
            universalIdentifier: agentTrigger.id,
            applicationId: flatAgent.applicationId,
            target: {
              type: 'AGENT' as const,
              agentId: flatAgent.id,
              agentTriggerId: agentTrigger.id,
            },
          };

          switch (agentTrigger.type) {
            case 'CRON':
              return {
                ...base,
                type: agentTrigger.type,
                settings: agentTrigger.settings,
              };
            case 'DATABASE_EVENT':
              return {
                ...base,
                type: agentTrigger.type,
                settings: agentTrigger.settings,
              };
            case 'APP_EVENT':
              return {
                ...base,
                type: agentTrigger.type,
                settings: agentTrigger.settings,
              };
          }
        }),
    );
