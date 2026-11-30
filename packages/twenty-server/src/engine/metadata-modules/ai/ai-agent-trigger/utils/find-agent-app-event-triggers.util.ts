import { type AgentAppEventTrigger } from 'twenty-shared/application';

import { type FlatAgentWithTrigger } from 'src/engine/metadata-modules/ai/ai-agent-trigger/types/flat-agent-with-trigger.type';
import { findActiveAgentTriggers } from 'src/engine/metadata-modules/ai/ai-agent-trigger/utils/find-active-agent-triggers.util';
import { type FlatAgentMaps } from 'src/engine/metadata-modules/flat-agent/types/flat-agent-maps.type';

// Only the emitting app's agents, so an event never runs another app's agent
export const findAgentAppEventTriggers = ({
  flatAgentMaps,
  applicationId,
  eventUniversalIdentifier,
}: {
  flatAgentMaps: FlatAgentMaps;
  applicationId: string;
  eventUniversalIdentifier: string;
}): FlatAgentWithTrigger<AgentAppEventTrigger>[] =>
  findActiveAgentTriggers({ flatAgentMaps, type: 'APP_EVENT' }).filter(
    ({ flatAgent, trigger }) =>
      flatAgent.applicationId === applicationId &&
      trigger.settings.eventUniversalIdentifier === eventUniversalIdentifier,
  );
