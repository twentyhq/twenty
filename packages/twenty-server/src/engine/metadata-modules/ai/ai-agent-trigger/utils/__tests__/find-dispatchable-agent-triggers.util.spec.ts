import {
  type AgentTrigger,
  getAgentTriggerUniversalIdentifier,
} from 'twenty-shared/application';

import { fromAgentManifestToUniversalFlatAgent } from 'src/engine/core-modules/application/utils/from-agent-manifest-to-universal-flat-agent.util';
import { findDispatchableAgentTriggers } from 'src/engine/metadata-modules/ai/ai-agent-trigger/utils/find-dispatchable-agent-triggers.util';
import { type FlatAgent } from 'src/engine/metadata-modules/flat-agent/types/flat-agent.type';
import { type FlatTrigger } from 'src/engine/metadata-modules/flat-trigger/types/flat-trigger.type';

const APPLICATION_UNIVERSAL_IDENTIFIER = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const AGENT_UNIVERSAL_IDENTIFIER = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const AGENT_TRIGGER_ID = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';

const TRIGGER_UNIVERSAL_IDENTIFIER = getAgentTriggerUniversalIdentifier({
  applicationUniversalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
  agentUniversalIdentifier: AGENT_UNIVERSAL_IDENTIFIER,
  agentTriggerId: AGENT_TRIGGER_ID,
});

const STALE_AGENT_TRIGGER: AgentTrigger = {
  id: AGENT_TRIGGER_ID,
  type: 'CRON',
  settings: { pattern: '0 0 1 1 *' },
  isActive: false,
  instructions: 'Stale instructions',
};

const buildFlatAgent = (overrides: Partial<FlatAgent> = {}): FlatAgent => ({
  ...fromAgentManifestToUniversalFlatAgent({
    agentManifest: {
      universalIdentifier: AGENT_UNIVERSAL_IDENTIFIER,
      name: 'agent',
      label: 'Agent',
      prompt: 'Help the user.',
    },
    applicationUniversalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
    now: '2026-11-30T10:00:00.000Z',
  }),
  id: 'agent-id',
  workspaceId: 'workspace-id',
  applicationId: 'application-id',
  navigationMenuItemIds: [],
  isActive: true,
  overrides: null,
  triggers: [STALE_AGENT_TRIGGER],
  ...overrides,
});

const buildFlatTrigger = (
  overrides: Partial<FlatTrigger> = {},
): FlatTrigger => ({
  id: 'trigger-id',
  universalIdentifier: TRIGGER_UNIVERSAL_IDENTIFIER,
  workspaceId: 'workspace-id',
  applicationId: 'application-id',
  applicationUniversalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
  type: 'CRON',
  settings: { pattern: '0 9 * * 1', spreadMs: 600_000 },
  universalSettings: { pattern: '0 9 * * 1', spreadMs: 600_000 },
  isActive: true,
  logicFunctionId: null,
  logicFunctionUniversalIdentifier: null,
  agentId: 'agent-id',
  agentUniversalIdentifier: AGENT_UNIVERSAL_IDENTIFIER,
  workflowId: null,
  workflowUniversalIdentifier: null,
  inboxThreadId: null,
  targetSettings: null,
  expiresAt: null,
  isPrivate: false,
  createdByUserWorkspaceId: null,
  createdAt: '2026-11-30T10:00:00.000Z',
  updatedAt: '2026-11-30T10:00:00.000Z',
  ...overrides,
});

const findTriggers = ({
  flatAgent = buildFlatAgent(),
  flatTrigger = buildFlatTrigger(),
}: {
  flatAgent?: FlatAgent;
  flatTrigger?: FlatTrigger;
}) =>
  findDispatchableAgentTriggers({
    flatAgentMaps: {
      byUniversalIdentifier: { [flatAgent.universalIdentifier]: flatAgent },
    },
    flatTriggerMaps: {
      byUniversalIdentifier: { [flatTrigger.universalIdentifier]: flatTrigger },
    },
  });

describe('findDispatchableAgentTriggers', () => {
  it('should read the trigger from its row, and from the agent only the id its runs are keyed on', () => {
    expect(findTriggers({})).toEqual([
      {
        universalIdentifier: TRIGGER_UNIVERSAL_IDENTIFIER,
        applicationId: 'application-id',
        target: {
          type: 'AGENT',
          agentId: 'agent-id',
          agentTriggerId: AGENT_TRIGGER_ID,
        },
        type: 'CRON',
        settings: { pattern: '0 9 * * 1', spreadMs: 600_000 },
      },
    ]);
  });

  it('should read every setting of a record event row by id, absent meaning any', () => {
    const settings = {
      watchedFieldMetadataIds: ['name-field-id'],
      batchMode: true,
      conditionTree: { type: 'literal', value: true },
    };

    expect(
      findTriggers({
        flatTrigger: buildFlatTrigger({
          type: 'DATABASE_EVENT',
          settings,
          universalSettings: {
            watchedFieldMetadataUniversalIdentifiers: ['company-name'],
          },
        }),
      }),
    ).toMatchObject([{ type: 'DATABASE_EVENT', settings }]);
  });

  it.each([
    ['a paused row', { flatTrigger: buildFlatTrigger({ isActive: false }) }],
    [
      'a row listening to an object that is gone',
      {
        flatTrigger: buildFlatTrigger({
          type: 'DATABASE_EVENT',
          settings: { objectMetadataId: null },
          universalSettings: { objectMetadataUniversalIdentifier: null },
        }),
      },
    ],
    [
      'a row of another agent',
      { flatTrigger: buildFlatTrigger({ agentId: 'other-agent-id' }) },
    ],
    [
      'a row its agent no longer names',
      { flatAgent: buildFlatAgent({ triggers: [] }) },
    ],
    [
      'a row that is not there',
      {
        flatTrigger: buildFlatTrigger({
          universalIdentifier: 'another-universal-identifier',
        }),
      },
    ],
    ['an inactive agent', { flatAgent: buildFlatAgent({ isActive: false }) }],
    [
      'a deleted agent',
      { flatAgent: buildFlatAgent({ deletedAt: '2026-01-01' }) },
    ],
  ])('should find no trigger for %s', (_, maps) => {
    expect(findTriggers(maps)).toEqual([]);
  });
});
