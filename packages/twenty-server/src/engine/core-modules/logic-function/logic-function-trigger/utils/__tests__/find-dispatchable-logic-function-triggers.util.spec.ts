import { findDispatchableLogicFunctionTriggers } from 'src/engine/core-modules/logic-function/logic-function-trigger/utils/find-dispatchable-logic-function-triggers.util';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { type FlatTrigger } from 'src/engine/metadata-modules/flat-trigger/types/flat-trigger.type';
import { type FlatLogicFunction } from 'src/engine/metadata-modules/logic-function/types/flat-logic-function.type';

const LOGIC_FUNCTION = {
  id: 'logic-function-id',
  universalIdentifier: 'logic-function-universal-identifier',
  retryLimit: 5,
  deletedAt: null,
} as FlatLogicFunction;

const TARGET = {
  type: 'LOGIC_FUNCTION',
  logicFunctionId: 'logic-function-id',
  logicFunctionUniversalIdentifier: 'logic-function-universal-identifier',
  retryLimit: 5,
};

const buildFlatTrigger = (overrides: Partial<FlatTrigger>) =>
  ({
    universalIdentifier: 'trigger-universal-identifier',
    applicationId: 'application-id',
    type: 'CRON',
    settings: { pattern: '0 9 * * 1' },
    universalSettings: { pattern: '0 9 * * 1' },
    isActive: true,
    logicFunctionId: 'logic-function-id',
    agentId: null,
    workflowId: null,
    targetSettings: null,
    ...overrides,
  }) as FlatTrigger;

const findTriggers = ({
  flatTriggers,
  logicFunction = LOGIC_FUNCTION,
}: {
  flatTriggers: FlatTrigger[];
  logicFunction?: FlatLogicFunction;
}) =>
  findDispatchableLogicFunctionTriggers({
    flatTriggerMaps: {
      byUniversalIdentifier: Object.fromEntries(
        flatTriggers.map((flatTrigger, index) => [
          `${flatTrigger.universalIdentifier}-${index}`,
          flatTrigger,
        ]),
      ),
    },
    flatLogicFunctionMaps: {
      byUniversalIdentifier: {
        [logicFunction.universalIdentifier]: logicFunction,
      },
      universalIdentifierById: {
        [logicFunction.id]: logicFunction.universalIdentifier,
      },
    } as FlatEntityMaps<FlatLogicFunction>,
  });

describe('findDispatchableLogicFunctionTriggers', () => {
  it('should read the cron pattern and spread of a row, targeting its logic function', () => {
    const settings = { pattern: '0 9 * * 1', spreadMs: 600_000 };

    expect(
      findTriggers({ flatTriggers: [buildFlatTrigger({ settings })] }),
    ).toEqual([
      {
        universalIdentifier: 'trigger-universal-identifier',
        applicationId: 'application-id',
        target: TARGET,
        type: 'CRON',
        settings,
      },
    ]);
  });

  it('should read the event of an app event row', () => {
    const settings = { eventUniversalIdentifier: 'event-universal-identifier' };

    expect(
      findTriggers({
        flatTriggers: [buildFlatTrigger({ type: 'APP_EVENT', settings })],
      }),
    ).toMatchObject([{ type: 'APP_EVENT', settings, target: TARGET }]);
  });

  it('should read every setting of a record event row by id, absent meaning any', () => {
    const settings = {
      objectMetadataId: 'company-id',
      action: 'updated' as const,
      watchedFieldMetadataIds: ['name-field-id'],
      batchMode: true,
      conditionTree: { type: 'literal', value: true },
    };

    expect(
      findTriggers({
        flatTriggers: [
          buildFlatTrigger({
            type: 'DATABASE_EVENT',
            settings,
            universalSettings: {
              objectMetadataUniversalIdentifier: 'company',
              watchedFieldMetadataUniversalIdentifiers: ['company-name'],
            },
          }),
          buildFlatTrigger({
            type: 'DATABASE_EVENT',
            settings: {},
            universalSettings: {},
          }),
        ],
      }).map((trigger) => trigger.settings),
    ).toEqual([settings, {}]);
  });

  it.each([
    ['is paused', buildFlatTrigger({ isActive: false })],
    [
      'listens to an object that is gone',
      buildFlatTrigger({
        type: 'DATABASE_EVENT',
        settings: { objectMetadataId: null },
        universalSettings: { objectMetadataUniversalIdentifier: null },
      }),
    ],
    [
      'watches a field that is gone',
      buildFlatTrigger({
        type: 'DATABASE_EVENT',
        settings: {
          objectMetadataId: 'company-id',
          watchedFieldMetadataIds: ['name-field-id'],
        },
        universalSettings: {
          objectMetadataUniversalIdentifier: 'company',
          watchedFieldMetadataUniversalIdentifiers: ['company-name', null],
        },
      }),
    ],
    [
      'targets an agent',
      buildFlatTrigger({ logicFunctionId: null, agentId: 'agent-id' }),
    ],
    [
      'targets a logic function that is not there',
      buildFlatTrigger({ logicFunctionId: 'unknown-logic-function-id' }),
    ],
  ])('should leave out a row that %s', (_, flatTrigger) => {
    expect(
      findTriggers({ flatTriggers: [flatTrigger, buildFlatTrigger({})] }),
    ).toHaveLength(1);
  });

  it('should leave out the rows of a deleted logic function', () => {
    expect(
      findTriggers({
        flatTriggers: [buildFlatTrigger({})],
        logicFunction: { ...LOGIC_FUNCTION, deletedAt: '2026-01-01' },
      }),
    ).toEqual([]);
  });
});
