import {
  type AgentTrigger,
  getAgentTriggerUniversalIdentifier,
} from 'twenty-shared/application';

import { createEmptyAllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-all-flat-entity-maps.constant';
import { type AllFlatEntityOperationRecordByMetadataName } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-operation-record-by-metadata-name.type';
import { type FlatAgent } from 'src/engine/metadata-modules/flat-agent/types/flat-agent.type';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { type FlatTrigger } from 'src/engine/metadata-modules/flat-trigger/types/flat-trigger.type';
import { AgentTriggersOnCreateSideEffectHandlerService } from 'src/engine/metadata-modules/metadata-side-effect/handlers/agent/services/agent-triggers-on-create-side-effect-handler.service';
import { AgentTriggersOnDeleteSideEffectHandlerService } from 'src/engine/metadata-modules/metadata-side-effect/handlers/agent/services/agent-triggers-on-delete-side-effect-handler.service';
import { AgentTriggersOnUpdateSideEffectHandlerService } from 'src/engine/metadata-modules/metadata-side-effect/handlers/agent/services/agent-triggers-on-update-side-effect-handler.service';
import { type UniversalFlatObjectMetadata } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-object-metadata.type';

const APPLICATION = '11111111-1111-4111-8111-111111111111';
const AGENT = '22222222-2222-4222-8222-222222222222';
const OTHER_AGENT = '33333333-3333-4333-8333-333333333333';
const COMPANY = '44444444-4444-4444-8444-444444444444';
const SIGNAL = '55555555-5555-4555-8555-555555555555';
const CRON_TRIGGER = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const DATABASE_EVENT_TRIGGER = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const CREATED_AT = '2026-01-01T00:00:00.000Z';

const CONTEXT = {
  buildOptions: {
    isSystemBuild: false,
    applicationUniversalIdentifier: APPLICATION,
  },
  workspaceCustomApplicationUniversalIdentifier: APPLICATION,
};

const cronTrigger = (overrides: Partial<AgentTrigger> = {}): AgentTrigger =>
  ({
    id: CRON_TRIGGER,
    type: 'CRON',
    isActive: true,
    instructions: null,
    settings: { pattern: '0 9 * * 1' },
    ...overrides,
  }) as AgentTrigger;

const databaseEventTrigger = (eventName: string): AgentTrigger => ({
  id: DATABASE_EVENT_TRIGGER,
  type: 'DATABASE_EVENT',
  isActive: true,
  instructions: 'Qualify it',
  settings: { eventName },
});

const buildAgent = (overrides: Partial<FlatAgent> = {}) =>
  ({
    universalIdentifier: AGENT,
    applicationUniversalIdentifier: APPLICATION,
    triggers: [],
    prompt: 'You qualify companies',
    createdAt: CREATED_AT,
    updatedAt: CREATED_AT,
    ...overrides,
  }) as FlatAgent;

const identifierOf = (agentTriggerId: string) =>
  getAgentTriggerUniversalIdentifier({
    applicationUniversalIdentifier: APPLICATION,
    agentUniversalIdentifier: AGENT,
    agentTriggerId,
  });

const buildStoredTrigger = (
  agentTrigger: AgentTrigger,
  overrides: Partial<FlatTrigger> = {},
) =>
  ({
    universalIdentifier: identifierOf(agentTrigger.id),
    applicationUniversalIdentifier: APPLICATION,
    type: agentTrigger.type,
    universalSettings: agentTrigger.settings,
    isActive: agentTrigger.isActive,
    logicFunctionUniversalIdentifier: null,
    agentUniversalIdentifier: AGENT,
    workflowUniversalIdentifier: null,
    targetSettings: { instructions: agentTrigger.instructions },
    createdAt: CREATED_AT,
    updatedAt: CREATED_AT,
    ...overrides,
  }) as FlatTrigger;

const buildRelatedFlatEntityMaps = ({
  storedAgent,
  storedTriggers = [],
}: {
  storedAgent?: FlatAgent;
  storedTriggers?: FlatTrigger[];
}) => {
  const relatedFlatEntityMaps = createEmptyAllFlatEntityMaps();

  relatedFlatEntityMaps.flatObjectMetadataMaps.byUniversalIdentifier[COMPANY] =
    {
      universalIdentifier: COMPANY,
      nameSingular: 'company',
    } as FlatObjectMetadata;

  if (storedAgent) {
    relatedFlatEntityMaps.flatAgentMaps.byUniversalIdentifier[AGENT] =
      storedAgent;
  }

  for (const storedTrigger of storedTriggers) {
    relatedFlatEntityMaps.flatTriggerMaps.byUniversalIdentifier[
      storedTrigger.universalIdentifier
    ] = storedTrigger;
  }

  return relatedFlatEntityMaps;
};

const update = ({
  storedAgent,
  agent,
  storedTriggers,
}: {
  storedAgent: FlatAgent;
  agent: FlatAgent;
  storedTriggers?: FlatTrigger[];
}) =>
  new AgentTriggersOnUpdateSideEffectHandlerService().buildSideEffects({
    flatEntity: agent,
    allFlatEntityOperationRecordByMetadataName: {},
    relatedFlatEntityMaps: buildRelatedFlatEntityMaps({
      storedAgent,
      storedTriggers,
    }),
    context: CONTEXT,
  });

describe('agent trigger side effect handlers', () => {
  describe('on create', () => {
    const create = (
      agent: FlatAgent,
      allFlatEntityOperationRecordByMetadataName: AllFlatEntityOperationRecordByMetadataName = {},
    ) =>
      new AgentTriggersOnCreateSideEffectHandlerService().buildSideEffects({
        flatEntity: agent,
        allFlatEntityOperationRecordByMetadataName,
        relatedFlatEntityMaps: buildRelatedFlatEntityMaps({}),
        context: CONTEXT,
      });

    it('creates one trigger row per trigger of the agent', () => {
      expect(
        create(
          buildAgent({
            triggers: [cronTrigger(), databaseEventTrigger('company.created')],
          }),
        ),
      ).toMatchObject({
        status: 'success',
        operations: {
          trigger: {
            flatEntityToCreate: {
              [identifierOf(CRON_TRIGGER)]: {
                type: 'CRON',
                agentUniversalIdentifier: AGENT,
                universalSettings: { pattern: '0 9 * * 1' },
              },
              [identifierOf(DATABASE_EVENT_TRIGGER)]: {
                type: 'DATABASE_EVENT',
                universalSettings: {
                  objectMetadataUniversalIdentifier: COMPANY,
                  action: 'created',
                },
                targetSettings: { instructions: 'Qualify it' },
              },
            },
            flatEntityToUpdate: {},
            flatEntityToDelete: {},
          },
        },
      });
    });

    it('does nothing for an agent without triggers', () => {
      expect(create(buildAgent())).toEqual({ status: 'noop' });
    });

    it('resolves an object created by the same migration', () => {
      const result = create(
        buildAgent({ triggers: [databaseEventTrigger('signal.created')] }),
        {
          objectMetadata: {
            flatEntityToCreate: {
              [SIGNAL]: {
                universalIdentifier: SIGNAL,
                applicationUniversalIdentifier: APPLICATION,
                nameSingular: 'signal',
              } as UniversalFlatObjectMetadata,
            },
            flatEntityToUpdate: {},
            flatEntityToDelete: {},
          },
        },
      );

      expect(result).toMatchObject({
        operations: {
          trigger: {
            flatEntityToCreate: {
              [identifierOf(DATABASE_EVENT_TRIGGER)]: {
                universalSettings: {
                  objectMetadataUniversalIdentifier: SIGNAL,
                },
              },
            },
          },
        },
      });
    });

    it('leaves triggers the agent validation rejects to that validation', () => {
      expect(
        create(
          buildAgent({
            triggers: [
              databaseEventTrigger('company.created'),
              cronTrigger({ settings: { pattern: 'every monday' } }),
            ],
          }),
        ),
      ).toEqual({ status: 'noop' });
      expect(
        create(buildAgent({ triggers: 'none' as unknown as AgentTrigger[] })),
      ).toEqual({ status: 'noop' });
    });

    it('creates no row for an object that does not exist', () => {
      expect(
        create(
          buildAgent({ triggers: [databaseEventTrigger('signal.created')] }),
        ),
      ).toEqual({ status: 'noop' });
    });
  });

  describe('on update', () => {
    it('leaves the rows alone when the triggers did not change', () => {
      expect(
        update({
          storedAgent: buildAgent({ triggers: [cronTrigger()] }),
          agent: buildAgent({
            triggers: [cronTrigger()],
            prompt: 'A new prompt',
          }),
          // A row the derivation would delete: proof that nothing is derived
          storedTriggers: [
            buildStoredTrigger(databaseEventTrigger('company.created')),
          ],
        }),
      ).toEqual({ status: 'noop' });
    });

    it('creates, updates and deletes rows to match the triggers', () => {
      const result = update({
        storedAgent: buildAgent({
          triggers: [cronTrigger(), databaseEventTrigger('company.created')],
        }),
        agent: buildAgent({
          triggers: [
            cronTrigger({ isActive: false }),
            {
              ...databaseEventTrigger('company.updated'),
              id: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
            },
          ],
        }),
        storedTriggers: [
          buildStoredTrigger(cronTrigger()),
          buildStoredTrigger(databaseEventTrigger('company.created')),
          buildStoredTrigger(cronTrigger(), {
            universalIdentifier: 'trigger-of-another-agent',
            agentUniversalIdentifier: OTHER_AGENT,
          }),
        ],
      });

      expect(result).toMatchObject({
        status: 'success',
        operations: {
          trigger: {
            flatEntityToUpdate: {
              [identifierOf(CRON_TRIGGER)]: { isActive: false },
            },
          },
        },
      });

      if (result.status !== 'success') {
        throw new Error('Expected a successful side effect');
      }

      expect(
        Object.keys(result.operations.trigger?.flatEntityToCreate ?? {}),
      ).toEqual([identifierOf('cccccccc-cccc-4ccc-8ccc-cccccccccccc')]);
      expect(
        Object.keys(result.operations.trigger?.flatEntityToUpdate ?? {}),
      ).toEqual([identifierOf(CRON_TRIGGER)]);
      expect(
        Object.keys(result.operations.trigger?.flatEntityToDelete ?? {}),
      ).toEqual([identifierOf(DATABASE_EVENT_TRIGGER)]);
    });

    it('leaves triggers the agent validation rejects to that validation', () => {
      expect(
        update({
          storedAgent: buildAgent({ triggers: [cronTrigger()] }),
          agent: buildAgent({
            triggers: [databaseEventTrigger('*.created')],
          }),
          storedTriggers: [buildStoredTrigger(cronTrigger())],
        }),
      ).toEqual({ status: 'noop' });
    });

    it('does nothing when the rows already match the changed triggers', () => {
      expect(
        update({
          storedAgent: buildAgent(),
          agent: buildAgent({ triggers: [cronTrigger()] }),
          storedTriggers: [buildStoredTrigger(cronTrigger())],
        }),
      ).toEqual({ status: 'noop' });
    });
  });

  describe('on delete', () => {
    it('deletes the trigger rows of the agent and no other', () => {
      const result =
        new AgentTriggersOnDeleteSideEffectHandlerService().buildSideEffects({
          flatEntity: buildAgent({ triggers: [cronTrigger()] }),
          allFlatEntityOperationRecordByMetadataName: {},
          relatedFlatEntityMaps: buildRelatedFlatEntityMaps({
            storedTriggers: [
              buildStoredTrigger(cronTrigger()),
              buildStoredTrigger(cronTrigger(), {
                universalIdentifier: 'trigger-of-another-agent',
                agentUniversalIdentifier: OTHER_AGENT,
              }),
            ],
          }),
          context: CONTEXT,
        });

      if (result.status !== 'success') {
        throw new Error('Expected a successful side effect');
      }

      expect(
        Object.keys(result.operations.trigger?.flatEntityToDelete ?? {}),
      ).toEqual([identifierOf(CRON_TRIGGER)]);
    });

    it('does nothing for an agent without trigger rows', () => {
      expect(
        new AgentTriggersOnDeleteSideEffectHandlerService().buildSideEffects({
          flatEntity: buildAgent(),
          allFlatEntityOperationRecordByMetadataName: {},
          relatedFlatEntityMaps: buildRelatedFlatEntityMaps({}),
          context: CONTEXT,
        }),
      ).toEqual({ status: 'noop' });
    });
  });
});
