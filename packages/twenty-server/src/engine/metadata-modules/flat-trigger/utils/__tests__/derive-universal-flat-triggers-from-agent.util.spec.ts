import { COMPANION_TRIGGER_DEFAULT_PROPERTIES } from 'src/engine/metadata-modules/flat-trigger/constants/companion-trigger-default-properties.constant';
import {
  type AgentTrigger,
  getAgentTriggerUniversalIdentifier,
} from 'twenty-shared/application';

import {
  APPLICATION,
  buildFlatTriggerDerivationLookup,
  COMPANY,
  FOREIGN_EVENT,
  OWN_EVENT,
} from 'src/engine/metadata-modules/flat-trigger/utils/__tests__/flat-trigger-derivation-lookup.fixture';
import { deriveUniversalFlatTriggersFromAgent } from 'src/engine/metadata-modules/flat-trigger/utils/derive-universal-flat-triggers-from-agent.util';

const AGENT = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const CRON_TRIGGER = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const DATABASE_EVENT_TRIGGER = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
const APP_EVENT_TRIGGER = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';
const CREATED_AT = '2026-01-01T00:00:00.000Z';

const derive = (triggers: AgentTrigger[]) =>
  deriveUniversalFlatTriggersFromAgent({
    universalFlatAgent: {
      universalIdentifier: AGENT,
      applicationUniversalIdentifier: APPLICATION,
      triggers,
      createdAt: CREATED_AT,
      updatedAt: CREATED_AT,
    },
    lookup: buildFlatTriggerDerivationLookup(),
  });

const identifierOf = (agentTriggerId: string) =>
  getAgentTriggerUniversalIdentifier({
    applicationUniversalIdentifier: APPLICATION,
    agentUniversalIdentifier: AGENT,
    agentTriggerId,
  });

describe('deriveUniversalFlatTriggersFromAgent', () => {
  it('derives one trigger per entry, with its activation and instructions', () => {
    expect(
      derive([
        {
          id: CRON_TRIGGER,
          type: 'CRON',
          isActive: false,
          instructions: null,
          settings: { pattern: '0 9 * * 1' },
        },
        {
          id: DATABASE_EVENT_TRIGGER,
          type: 'DATABASE_EVENT',
          isActive: true,
          instructions: 'Qualify the new company',
          conversation: { scope: 'TRIGGER' },
          settings: { eventName: 'company.created' },
        },
        {
          id: APP_EVENT_TRIGGER,
          type: 'APP_EVENT',
          isActive: true,
          instructions: null,
          settings: { eventUniversalIdentifier: OWN_EVENT },
        },
      ]),
    ).toEqual([
      {
        universalIdentifier: identifierOf(CRON_TRIGGER),
        applicationUniversalIdentifier: APPLICATION,
        type: 'CRON',
        universalSettings: { pattern: '0 9 * * 1' },
        isActive: false,
        logicFunctionUniversalIdentifier: null,
        agentUniversalIdentifier: AGENT,
        workflowUniversalIdentifier: null,
        ...COMPANION_TRIGGER_DEFAULT_PROPERTIES,
        targetSettings: { instructions: null },
        createdAt: CREATED_AT,
        updatedAt: CREATED_AT,
      },
      expect.objectContaining({
        universalIdentifier: identifierOf(DATABASE_EVENT_TRIGGER),
        type: 'DATABASE_EVENT',
        universalSettings: {
          objectMetadataUniversalIdentifier: COMPANY,
          action: 'created',
        },
        isActive: true,
        targetSettings: {
          instructions: 'Qualify the new company',
          conversation: { scope: 'TRIGGER' },
        },
      }),
      expect.objectContaining({
        universalIdentifier: identifierOf(APP_EVENT_TRIGGER),
        type: 'APP_EVENT',
        universalSettings: { eventUniversalIdentifier: OWN_EVENT },
      }),
    ]);
  });

  it('derives no trigger from an agent that has none', () => {
    expect(derive([])).toEqual([]);
  });

  it('skips the entries that could never fire and keeps the others', () => {
    expect(
      derive([
        {
          id: DATABASE_EVENT_TRIGGER,
          type: 'DATABASE_EVENT',
          isActive: true,
          instructions: null,
          settings: { eventName: 'renamedObject.created' },
        },
        {
          id: APP_EVENT_TRIGGER,
          type: 'APP_EVENT',
          isActive: true,
          instructions: null,
          settings: { eventUniversalIdentifier: FOREIGN_EVENT },
        },
        {
          id: CRON_TRIGGER,
          type: 'CRON',
          isActive: true,
          instructions: null,
          settings: { pattern: '0 9 * * 1' },
        },
      ]).map(({ universalIdentifier }) => universalIdentifier),
    ).toEqual([identifierOf(CRON_TRIGGER)]);
  });
});
