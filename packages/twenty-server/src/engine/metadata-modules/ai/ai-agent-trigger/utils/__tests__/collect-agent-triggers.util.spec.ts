import { type AgentTrigger } from 'twenty-shared/application';

import { addAllFlatEntitiesToFlatEntityMaps } from 'src/engine/core-modules/application/application-manifest/utils/__tests__/add-all-flat-entities-to-flat-entity-maps.test-util';
import { fromAgentManifestToUniversalFlatAgent } from 'src/engine/core-modules/application/utils/from-agent-manifest-to-universal-flat-agent.util';
import { collectAgentTriggers } from 'src/engine/metadata-modules/ai/ai-agent-trigger/utils/collect-agent-triggers.util';
import { type FlatAgent } from 'src/engine/metadata-modules/flat-agent/types/flat-agent.type';
import { type FlatAgentMaps } from 'src/engine/metadata-modules/flat-agent/types/flat-agent-maps.type';
import { createEmptyAllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-all-flat-entity-maps.constant';

const APPLICATION_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const EVENT_UNIVERSAL_IDENTIFIER = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';

const buildAppEventTrigger = ({
  id,
  isActive = true,
}: {
  id: string;
  isActive?: boolean;
}): AgentTrigger => ({
  id,
  type: 'APP_EVENT',
  isActive,
  instructions: null,
  settings: { eventUniversalIdentifier: EVENT_UNIVERSAL_IDENTIFIER },
});

const buildFlatAgent = ({
  id,
  applicationId = APPLICATION_ID,
  isActive = true,
  overrides = null,
  triggers,
}: {
  id: string;
  applicationId?: string;
  isActive?: boolean;
  overrides?: FlatAgent['overrides'];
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
  overrides,
  triggers,
});

const buildFlatAgentMaps = (flatAgents: FlatAgent[]): FlatAgentMaps =>
  addAllFlatEntitiesToFlatEntityMaps({
    flatEntities: flatAgents,
    flatEntityMaps: createEmptyAllFlatEntityMaps().flatAgentMaps,
  });

const collectAgentAndTriggerIds = (flatAgents: FlatAgent[]) =>
  collectAgentTriggers(buildFlatAgentMaps(flatAgents)).map(
    ({ target }) => `${target.agentId}:${target.agentTriggerId}`,
  );

describe('collectAgentTriggers', () => {
  it('should collect every kind of trigger with its settings, the agent to run and its application', () => {
    const cronSettings = { pattern: '0 9 * * 1' };
    const databaseEventSettings = { eventName: 'person.created' };

    expect(
      collectAgentTriggers(
        buildFlatAgentMaps([
          buildFlatAgent({
            id: 'agent-id',
            triggers: [
              {
                id: 'on-cron',
                type: 'CRON',
                isActive: true,
                instructions: 'Send the weekly digest',
                settings: cronSettings,
              },
              {
                id: 'on-record',
                type: 'DATABASE_EVENT',
                isActive: true,
                instructions: null,
                settings: databaseEventSettings,
              },
              buildAppEventTrigger({ id: 'on-event' }),
            ],
          }),
        ]),
      ),
    ).toEqual([
      {
        universalIdentifier: 'on-cron',
        applicationId: APPLICATION_ID,
        target: {
          type: 'AGENT',
          agentId: 'agent-id',
          agentTriggerId: 'on-cron',
        },
        type: 'CRON',
        settings: cronSettings,
      },
      {
        universalIdentifier: 'on-record',
        applicationId: APPLICATION_ID,
        target: {
          type: 'AGENT',
          agentId: 'agent-id',
          agentTriggerId: 'on-record',
        },
        type: 'DATABASE_EVENT',
        settings: databaseEventSettings,
      },
      {
        universalIdentifier: 'on-event',
        applicationId: APPLICATION_ID,
        target: {
          type: 'AGENT',
          agentId: 'agent-id',
          agentTriggerId: 'on-event',
        },
        type: 'APP_EVENT',
        settings: { eventUniversalIdentifier: EVENT_UNIVERSAL_IDENTIFIER },
      },
    ]);
  });

  it('should collect only the active triggers of active agents, whatever their application', () => {
    expect(
      collectAgentAndTriggerIds([
        buildFlatAgent({
          id: 'listening',
          triggers: [
            buildAppEventTrigger({ id: 'on-event' }),
            buildAppEventTrigger({ id: 'paused', isActive: false }),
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
      ]),
    ).toEqual(['listening:on-event', 'other-app:other-app-trigger']);
  });

  it('should ignore the triggers of an agent the workspace archived', () => {
    expect(
      collectAgentAndTriggerIds([
        buildFlatAgent({
          id: 'archived',
          overrides: {
            'workspace-custom-application-universal-identifier': {
              isActive: false,
            },
          },
          triggers: [buildAppEventTrigger({ id: 'on-event' })],
        }),
      ]),
    ).toEqual([]);
  });
});
