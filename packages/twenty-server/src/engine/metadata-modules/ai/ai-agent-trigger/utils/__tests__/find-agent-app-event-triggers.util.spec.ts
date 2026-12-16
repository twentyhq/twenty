import { type AgentTrigger } from 'twenty-shared/application';

import { addAllFlatEntitiesToFlatEntityMaps } from 'src/engine/core-modules/application/application-manifest/utils/__tests__/add-all-flat-entities-to-flat-entity-maps.test-util';
import { fromAgentManifestToUniversalFlatAgent } from 'src/engine/core-modules/application/utils/from-agent-manifest-to-universal-flat-agent.util';
import { findAgentAppEventTriggers } from 'src/engine/metadata-modules/ai/ai-agent-trigger/utils/find-agent-app-event-triggers.util';
import { type FlatAgent } from 'src/engine/metadata-modules/flat-agent/types/flat-agent.type';
import { type FlatAgentMaps } from 'src/engine/metadata-modules/flat-agent/types/flat-agent-maps.type';
import { createEmptyAllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-all-flat-entity-maps.constant';

const APPLICATION_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const EVENT_UNIVERSAL_IDENTIFIER = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';

const buildAppEventTrigger = ({
  id,
  eventUniversalIdentifier = EVENT_UNIVERSAL_IDENTIFIER,
  isActive = true,
}: {
  id: string;
  eventUniversalIdentifier?: string;
  isActive?: boolean;
}): AgentTrigger => ({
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
}): FlatAgent => ({
  ...fromAgentManifestToUniversalFlatAgent({
    agentManifest: {
      universalIdentifier: id,
      name: id,
      label: 'Agent',
      prompt: 'Help the user.',
    },
    applicationUniversalIdentifier: 'application-universal-identifier',
    now: '2026-11-30T10:00:00.000Z',
  }),
  id,
  workspaceId: 'workspace-id',
  applicationId,
  navigationMenuItemIds: [],
  isActive,
  triggers,
});

const buildFlatAgentMaps = (flatAgents: FlatAgent[]): FlatAgentMaps =>
  addAllFlatEntitiesToFlatEntityMaps({
    flatEntities: flatAgents,
    flatEntityMaps: createEmptyAllFlatEntityMaps().flatAgentMaps,
  });

describe('findAgentAppEventTriggers', () => {
  it('should find only the active triggers of the emitting app on that event', () => {
    const flatAgentMaps = buildFlatAgentMaps([
      buildFlatAgent({
        id: 'listening',
        triggers: [
          buildAppEventTrigger({ id: 'on-event' }),
          buildAppEventTrigger({ id: 'paused', isActive: false }),
          buildAppEventTrigger({
            id: 'other-event',
            eventUniversalIdentifier: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
          }),
        ],
      }),
      buildFlatAgent({
        id: 'other-app',
        applicationId: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
        triggers: [buildAppEventTrigger({ id: 'other-app-trigger' })],
      }),
      buildFlatAgent({
        id: 'inactive-agent',
        isActive: false,
        triggers: [buildAppEventTrigger({ id: 'inactive-agent-trigger' })],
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
