import { type AgentTrigger } from 'twenty-shared/application';

import { findAgentAppEventTriggers } from 'src/engine/metadata-modules/ai/ai-agent-trigger/utils/find-agent-app-event-triggers.util';
import { type FlatAgent } from 'src/engine/metadata-modules/flat-agent/types/flat-agent.type';
import { type FlatAgentMaps } from 'src/engine/metadata-modules/flat-agent/types/flat-agent-maps.type';

const APPLICATION_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const EVENT_UNIVERSAL_IDENTIFIER = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';

const buildAppEventTrigger = (
  id: string,
  eventUniversalIdentifier = EVENT_UNIVERSAL_IDENTIFIER,
  isActive = true,
): AgentTrigger => ({
  id,
  type: 'APP_EVENT',
  isActive,
  instructions: null,
  settings: { eventUniversalIdentifier },
});

const buildFlatAgent = ({
  id,
  applicationId = APPLICATION_ID,
  isActive = true,
  triggers,
}: {
  id: string;
  applicationId?: string;
  isActive?: boolean;
  triggers: AgentTrigger[];
}) =>
  ({
    id,
    universalIdentifier: id,
    applicationId,
    isActive,
    overrides: null,
    triggers,
  }) as unknown as FlatAgent;

const buildFlatAgentMaps = (flatAgents: FlatAgent[]): FlatAgentMaps =>
  ({
    byUniversalIdentifier: Object.fromEntries(
      flatAgents.map((flatAgent) => [flatAgent.universalIdentifier, flatAgent]),
    ),
  }) as unknown as FlatAgentMaps;

describe('findAgentAppEventTriggers', () => {
  it('should find only the active triggers of the emitting app on that event', () => {
    const flatAgentMaps = buildFlatAgentMaps([
      buildFlatAgent({
        id: 'listening',
        triggers: [
          buildAppEventTrigger('on-event'),
          buildAppEventTrigger('paused', EVENT_UNIVERSAL_IDENTIFIER, false),
          buildAppEventTrigger(
            'other-event',
            'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
          ),
        ],
      }),
      buildFlatAgent({
        id: 'other-app',
        applicationId: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
        triggers: [buildAppEventTrigger('other-app-trigger')],
      }),
      buildFlatAgent({
        id: 'inactive-agent',
        isActive: false,
        triggers: [buildAppEventTrigger('inactive-agent-trigger')],
      }),
    ]);

    expect(
      findAgentAppEventTriggers({
        flatAgentMaps,
        applicationId: APPLICATION_ID,
        eventUniversalIdentifier: EVENT_UNIVERSAL_IDENTIFIER,
      }).map(({ flatAgent, trigger }) => `${flatAgent.id}:${trigger.id}`),
    ).toEqual(['listening:on-event']);
  });
});
