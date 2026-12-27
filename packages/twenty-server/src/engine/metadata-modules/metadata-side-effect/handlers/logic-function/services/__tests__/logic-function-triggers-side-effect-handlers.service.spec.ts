import { getLogicFunctionTriggerUniversalIdentifier } from 'twenty-shared/application';
import { HTTPMethod } from 'twenty-shared/types';

import { createEmptyAllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-all-flat-entity-maps.constant';
import { type FlatEventMetadata } from 'src/engine/metadata-modules/flat-event-metadata/types/flat-event-metadata.type';
import { type FlatLogicFunction } from 'src/engine/metadata-modules/logic-function/types/flat-logic-function.type';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { type FlatTrigger } from 'src/engine/metadata-modules/flat-trigger/types/flat-trigger.type';
import { LogicFunctionTriggersOnCreateSideEffectHandlerService } from 'src/engine/metadata-modules/metadata-side-effect/handlers/logic-function/services/logic-function-triggers-on-create-side-effect-handler.service';
import { LogicFunctionTriggersOnDeleteSideEffectHandlerService } from 'src/engine/metadata-modules/metadata-side-effect/handlers/logic-function/services/logic-function-triggers-on-delete-side-effect-handler.service';
import { LogicFunctionTriggersOnUpdateSideEffectHandlerService } from 'src/engine/metadata-modules/metadata-side-effect/handlers/logic-function/services/logic-function-triggers-on-update-side-effect-handler.service';

const APPLICATION = '11111111-1111-4111-8111-111111111111';
const LOGIC_FUNCTION = '22222222-2222-4222-8222-222222222222';
const COMPANY = '33333333-3333-4333-8333-333333333333';
const MESSAGE_ADDED = '44444444-4444-4444-8444-444444444444';
const CREATED_AT = '2026-01-01T00:00:00.000Z';

const CONTEXT = {
  buildOptions: {
    isSystemBuild: false,
    applicationUniversalIdentifier: APPLICATION,
  },
  workspaceCustomApplicationUniversalIdentifier: 'workspace-custom-application',
};

const buildLogicFunction = (overrides: Partial<FlatLogicFunction> = {}) =>
  ({
    universalIdentifier: LOGIC_FUNCTION,
    applicationUniversalIdentifier: APPLICATION,
    name: 'on-company-created',
    deletedAt: null,
    cronTriggerSettings: null,
    databaseEventTriggerSettings: null,
    appEventTriggerSettings: null,
    httpRouteTriggerSettings: null,
    createdAt: CREATED_AT,
    updatedAt: CREATED_AT,
    ...overrides,
  }) as FlatLogicFunction;

const identifierOf = (triggerType: FlatTrigger['type']) =>
  getLogicFunctionTriggerUniversalIdentifier({
    applicationUniversalIdentifier: APPLICATION,
    logicFunctionUniversalIdentifier: LOGIC_FUNCTION,
    triggerType,
  });

const buildStoredTrigger = (
  overrides: Pick<FlatTrigger, 'type' | 'universalSettings'>,
) =>
  ({
    universalIdentifier: identifierOf(overrides.type),
    applicationUniversalIdentifier: APPLICATION,
    isActive: true,
    logicFunctionUniversalIdentifier: LOGIC_FUNCTION,
    agentUniversalIdentifier: null,
    workflowUniversalIdentifier: null,
    targetSettings: null,
    createdAt: CREATED_AT,
    updatedAt: CREATED_AT,
    ...overrides,
  }) as FlatTrigger;

const STORED_CRON_TRIGGER = buildStoredTrigger({
  type: 'CRON',
  universalSettings: { pattern: '0 9 * * 1' },
});
const STORED_DATABASE_EVENT_TRIGGER = buildStoredTrigger({
  type: 'DATABASE_EVENT',
  universalSettings: {
    objectMetadataUniversalIdentifier: COMPANY,
    action: 'created',
  },
});

const HTTP_ROUTE_TRIGGER_SETTINGS = {
  path: '/orders/:id',
  httpMethod: HTTPMethod.POST,
  isAuthRequired: true,
};
const ROUTE_TRIGGER_SETTINGS = {
  path: '/orders/:id',
  httpMethods: [HTTPMethod.POST],
  isAuthRequired: true,
};
const STORED_ROUTE_TRIGGER = buildStoredTrigger({
  type: 'ROUTE',
  universalSettings: ROUTE_TRIGGER_SETTINGS,
});

const buildRelatedFlatEntityMaps = ({
  storedLogicFunction,
  storedTriggers = [],
}: {
  storedLogicFunction?: FlatLogicFunction;
  storedTriggers?: FlatTrigger[];
}) => {
  const relatedFlatEntityMaps = createEmptyAllFlatEntityMaps();

  relatedFlatEntityMaps.flatObjectMetadataMaps.byUniversalIdentifier[COMPANY] =
    {
      universalIdentifier: COMPANY,
      nameSingular: 'company',
    } as FlatObjectMetadata;
  relatedFlatEntityMaps.flatEventMetadataMaps.byUniversalIdentifier[
    MESSAGE_ADDED
  ] = {
    universalIdentifier: MESSAGE_ADDED,
    applicationUniversalIdentifier: APPLICATION,
  } as FlatEventMetadata;

  if (storedLogicFunction) {
    relatedFlatEntityMaps.flatLogicFunctionMaps.byUniversalIdentifier[
      LOGIC_FUNCTION
    ] = storedLogicFunction;
  }

  for (const storedTrigger of storedTriggers) {
    relatedFlatEntityMaps.flatTriggerMaps.byUniversalIdentifier[
      storedTrigger.universalIdentifier
    ] = storedTrigger;
  }

  return relatedFlatEntityMaps;
};

const update = ({
  storedLogicFunction,
  logicFunction,
  storedTriggers,
}: {
  storedLogicFunction: FlatLogicFunction;
  logicFunction: FlatLogicFunction;
  storedTriggers?: FlatTrigger[];
}) =>
  new LogicFunctionTriggersOnUpdateSideEffectHandlerService().buildSideEffects({
    flatEntity: logicFunction,
    allFlatEntityOperationRecordByMetadataName: {},
    relatedFlatEntityMaps: buildRelatedFlatEntityMaps({
      storedLogicFunction,
      storedTriggers,
    }),
    context: CONTEXT,
  });

const operationKeys = (result: ReturnType<typeof update>) => {
  if (result.status !== 'success') {
    throw new Error('Expected a successful side effect');
  }

  return {
    created: Object.keys(result.operations.trigger?.flatEntityToCreate ?? {}),
    updated: Object.keys(result.operations.trigger?.flatEntityToUpdate ?? {}),
    deleted: Object.keys(result.operations.trigger?.flatEntityToDelete ?? {}),
  };
};

describe('logic function trigger side effect handlers', () => {
  describe('on create', () => {
    const create = (logicFunction: FlatLogicFunction) =>
      new LogicFunctionTriggersOnCreateSideEffectHandlerService().buildSideEffects(
        {
          flatEntity: logicFunction,
          allFlatEntityOperationRecordByMetadataName: {},
          relatedFlatEntityMaps: buildRelatedFlatEntityMaps({}),
          context: CONTEXT,
        },
      );

    it('creates one trigger row per kind of trigger', () => {
      expect(
        create(
          buildLogicFunction({
            cronTriggerSettings: { pattern: '0 9 * * 1' },
            databaseEventTriggerSettings: { eventName: 'company.created' },
            appEventTriggerSettings: {
              eventUniversalIdentifier: MESSAGE_ADDED,
            },
            httpRouteTriggerSettings: HTTP_ROUTE_TRIGGER_SETTINGS,
          }),
        ),
      ).toMatchObject({
        status: 'success',
        operations: {
          trigger: {
            flatEntityToCreate: {
              [identifierOf('CRON')]: {
                logicFunctionUniversalIdentifier: LOGIC_FUNCTION,
                universalSettings: { pattern: '0 9 * * 1' },
              },
              [identifierOf('DATABASE_EVENT')]: {
                universalSettings: {
                  objectMetadataUniversalIdentifier: COMPANY,
                  action: 'created',
                },
              },
              [identifierOf('APP_EVENT')]: {
                universalSettings: { eventUniversalIdentifier: MESSAGE_ADDED },
              },
              [identifierOf('ROUTE')]: {
                logicFunctionUniversalIdentifier: LOGIC_FUNCTION,
                universalSettings: ROUTE_TRIGGER_SETTINGS,
                targetSettings: null,
              },
            },
          },
        },
      });
    });

    it('does nothing for a function without triggers', () => {
      expect(create(buildLogicFunction())).toEqual({ status: 'noop' });
    });
  });

  describe('on update', () => {
    it('leaves the rows alone when the triggers did not change', () => {
      const cronTriggerSettings = { pattern: '0 9 * * 1' };

      expect(
        update({
          storedLogicFunction: buildLogicFunction({ cronTriggerSettings }),
          logicFunction: buildLogicFunction({
            cronTriggerSettings,
            name: 'renamed',
          }),
          // A row the derivation would delete: proof that nothing is derived
          storedTriggers: [STORED_DATABASE_EVENT_TRIGGER],
        }),
      ).toEqual({ status: 'noop' });
    });

    it('creates, updates and deletes rows to match the triggers', () => {
      expect(
        operationKeys(
          update({
            storedLogicFunction: buildLogicFunction({
              cronTriggerSettings: { pattern: '0 9 * * 1' },
              databaseEventTriggerSettings: { eventName: 'company.created' },
            }),
            logicFunction: buildLogicFunction({
              cronTriggerSettings: { pattern: '0 10 * * 1' },
              appEventTriggerSettings: {
                eventUniversalIdentifier: MESSAGE_ADDED,
              },
            }),
            storedTriggers: [
              STORED_CRON_TRIGGER,
              STORED_DATABASE_EVENT_TRIGGER,
            ],
          }),
        ),
      ).toEqual({
        created: [identifierOf('APP_EVENT')],
        updated: [identifierOf('CRON')],
        deleted: [identifierOf('DATABASE_EVENT')],
      });
    });

    it('creates, updates and deletes the route row as the route of the function changes', () => {
      const withoutRoute = buildLogicFunction();
      const withRoute = buildLogicFunction({
        httpRouteTriggerSettings: HTTP_ROUTE_TRIGGER_SETTINGS,
      });

      expect(
        operationKeys(
          update({
            storedLogicFunction: withoutRoute,
            logicFunction: withRoute,
          }),
        ),
      ).toEqual({ created: [identifierOf('ROUTE')], updated: [], deleted: [] });
      expect(
        operationKeys(
          update({
            storedLogicFunction: withRoute,
            logicFunction: buildLogicFunction({
              httpRouteTriggerSettings: {
                ...HTTP_ROUTE_TRIGGER_SETTINGS,
                path: '/invoices/:id',
              },
            }),
            storedTriggers: [STORED_ROUTE_TRIGGER],
          }),
        ),
      ).toEqual({ created: [], updated: [identifierOf('ROUTE')], deleted: [] });
      expect(
        operationKeys(
          update({
            storedLogicFunction: withRoute,
            logicFunction: withoutRoute,
            storedTriggers: [STORED_ROUTE_TRIGGER],
          }),
        ),
      ).toEqual({ created: [], updated: [], deleted: [identifierOf('ROUTE')] });
    });

    it('deletes the rows of a function that gets soft deleted', () => {
      const cronTriggerSettings = { pattern: '0 9 * * 1' };

      expect(
        operationKeys(
          update({
            storedLogicFunction: buildLogicFunction({ cronTriggerSettings }),
            logicFunction: buildLogicFunction({
              cronTriggerSettings,
              deletedAt: CREATED_AT,
            }),
            storedTriggers: [STORED_CRON_TRIGGER],
          }),
        ),
      ).toEqual({
        created: [],
        updated: [],
        deleted: [identifierOf('CRON')],
      });
    });
  });

  describe('on delete', () => {
    it('deletes the trigger rows of the function', () => {
      const result =
        new LogicFunctionTriggersOnDeleteSideEffectHandlerService().buildSideEffects(
          {
            flatEntity: buildLogicFunction(),
            allFlatEntityOperationRecordByMetadataName: {},
            relatedFlatEntityMaps: buildRelatedFlatEntityMaps({
              storedTriggers: [
                STORED_CRON_TRIGGER,
                STORED_DATABASE_EVENT_TRIGGER,
              ],
            }),
            context: CONTEXT,
          },
        );

      expect(operationKeys(result)).toEqual({
        created: [],
        updated: [],
        deleted: [identifierOf('CRON'), identifierOf('DATABASE_EVENT')],
      });
    });
  });
});
