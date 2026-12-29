import { getAgentTriggerUniversalIdentifier } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { type RunnableAgentTrigger } from 'src/engine/metadata-modules/ai/ai-agent-trigger/types/runnable-agent-trigger.type';
import { type AgentEntity } from 'src/engine/metadata-modules/ai/ai-agent/entities/agent.entity';
import { type FlatTrigger } from 'src/engine/metadata-modules/flat-trigger/types/flat-trigger.type';

// Jobs and suspended runs name the trigger by the id its agent gives it, which the row's identifier hashes.
// Servers of the next version name it by the row's identifier, and share their queue with this one during a deploy
export const findRunnableAgentTrigger = ({
  agent,
  agentTriggerId,
  applicationUniversalIdentifier,
  flatTriggerMaps,
}: {
  agent: Pick<AgentEntity, 'id' | 'universalIdentifier' | 'isActive'>;
  agentTriggerId: string;
  applicationUniversalIdentifier: string | undefined;
  flatTriggerMaps: {
    byUniversalIdentifier: Partial<
      Record<
        string,
        Pick<FlatTrigger, 'isActive' | 'agentId' | 'targetSettings'>
      >
    >;
  };
}): RunnableAgentTrigger | undefined => {
  if (!agent.isActive || !isDefined(applicationUniversalIdentifier)) {
    return undefined;
  }

  const flatTrigger =
    flatTriggerMaps.byUniversalIdentifier[agentTriggerId] ??
    flatTriggerMaps.byUniversalIdentifier[
      getAgentTriggerUniversalIdentifier({
        applicationUniversalIdentifier,
        agentUniversalIdentifier: agent.universalIdentifier,
        agentTriggerId,
      })
    ];

  if (
    !isDefined(flatTrigger) ||
    !flatTrigger.isActive ||
    flatTrigger.agentId !== agent.id ||
    !isDefined(flatTrigger.targetSettings) ||
    !('instructions' in flatTrigger.targetSettings)
  ) {
    return undefined;
  }

  return { ...flatTrigger.targetSettings, id: agentTriggerId };
};
