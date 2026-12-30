import { type DatabaseEventTriggerSettings } from 'twenty-shared/application';
import { FieldMetadataType } from 'twenty-shared/types';

import {
  type AgentTriggersRow,
  buildDatabaseEventTriggerConditionTreeConversions,
  type LogicFunctionDatabaseEventTriggerRow,
} from 'src/database/commands/upgrade-version-command/2-65/utils/build-database-event-trigger-condition-tree-conversions.util';
import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { getFlatFieldMetadataMock } from 'src/engine/metadata-modules/flat-field-metadata/__mocks__/get-flat-field-metadata.mock';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { getFlatObjectMetadataMock } from 'src/engine/metadata-modules/flat-object-metadata/__mocks__/get-flat-object-metadata.mock';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { addFlatEntityToFlatEntityMapsThroughMutationOrThrow } from 'src/engine/workspace-manager/workspace-migration/utils/add-flat-entity-to-flat-entity-maps-through-mutation-or-throw.util';

const buildMaps = () => {
  const flatObjectMetadataMaps: FlatEntityMaps<FlatObjectMetadata> =
    createEmptyFlatEntityMaps();
  const flatFieldMetadataMaps: FlatEntityMaps<FlatFieldMetadata> =
    createEmptyFlatEntityMaps();

  addFlatEntityToFlatEntityMapsThroughMutationOrThrow({
    flatEntity: getFlatObjectMetadataMock({
      id: 'company-id',
      universalIdentifier: 'company',
      nameSingular: 'company',
      fieldIds: ['employees-id', 'stage-id'],
    }),
    flatEntityMapsToMutate: flatObjectMetadataMaps,
  });

  for (const field of [
    { id: 'employees-id', name: 'headcount', type: FieldMetadataType.NUMBER },
    { id: 'stage-id', name: 'stage', type: FieldMetadataType.SELECT },
  ]) {
    addFlatEntityToFlatEntityMapsThroughMutationOrThrow({
      flatEntity: getFlatFieldMetadataMock({
        ...field,
        universalIdentifier: field.id.replace('-id', ''),
        objectMetadataId: 'company-id',
      }),
      flatEntityMapsToMutate: flatFieldMetadataMaps,
    });
  }

  return { flatObjectMetadataMaps, flatFieldMetadataMaps };
};

const buildLegacySettings = ({
  condition,
  conditionBindings = {},
}: {
  condition: string;
  conditionBindings?: Record<string, string>;
}): DatabaseEventTriggerSettings & {
  conditionBindings: Record<string, string>;
} => ({
  eventName: 'company.updated',
  batchMode: true,
  condition,
  conditionBindings,
});

const buildAgent = (settings: DatabaseEventTriggerSettings): AgentTriggersRow => ({
  triggers: [
    {
      id: 'trigger',
      type: 'DATABASE_EVENT',
      settings,
      isActive: true,
      instructions: null,
    },
    {
      id: 'cron-trigger',
      type: 'CRON',
      settings: { pattern: '0 9 * * 1' },
      isActive: true,
      instructions: null,
    },
  ],
  id: 'agent-id',
});

const buildLogicFunction = (
  databaseEventTriggerSettings: DatabaseEventTriggerSettings,
): LogicFunctionDatabaseEventTriggerRow => ({
  id: 'logic-function-id',
  databaseEventTriggerSettings,
});

const convert = ({
  agents = [],
  logicFunctions = [],
}: {
  agents?: AgentTriggersRow[];
  logicFunctions?: LogicFunctionDatabaseEventTriggerRow[];
}) =>
  buildDatabaseEventTriggerConditionTreeConversions({
    agents,
    logicFunctions,
    ...buildMaps(),
  });

const RENAMED_CONDITION_TREE = {
  type: 'GROUP',
  logicalOperator: 'AND',
  children: [
    {
      type: 'COMPARISON',
      operator: 'GREATER_THAN',
      left: { type: 'FIELD', fieldUniversalIdentifier: 'employees' },
      right: { type: 'LITERAL', value: 10 },
    },
    {
      type: 'COMPARISON',
      operator: 'NOT_EQUAL',
      left: {
        type: 'FIELD',
        fieldUniversalIdentifier: 'stage',
        isPreviousValue: true,
      },
      right: { type: 'LITERAL', value: 'WON' },
    },
  ],
};

describe('buildDatabaseEventTriggerConditionTreeConversions', () => {
  it('should store agent and logic function conditions as trees reading the bound fields by identifier', () => {
    const settings = buildLegacySettings({
      condition: 'employees > 10 and previous.stage != "WON"',
      conditionBindings: { employees: 'employees', 'previous.stage': 'stage' },
    });

    const {
      agentsToUpdate,
      logicFunctionsToUpdate,
      textConditionOwnerIds,
    } = convert({
      agents: [buildAgent(settings)],
      logicFunctions: [buildLogicFunction(settings)],
    });

    const convertedSettings = {
      eventName: 'company.updated',
      batchMode: true,
      conditionTree: RENAMED_CONDITION_TREE,
    };

    expect(textConditionOwnerIds).toEqual([]);
    expect(agentsToUpdate).toHaveLength(1);
    expect(agentsToUpdate[0].triggers).toEqual([
      expect.objectContaining({ id: 'trigger', settings: convertedSettings }),
      expect.objectContaining({
        id: 'cron-trigger',
        settings: { pattern: '0 9 * * 1' },
      }),
    ]);
    expect(logicFunctionsToUpdate).toEqual([
      expect.objectContaining({
        id: 'logic-function-id',
        databaseEventTriggerSettings: convertedSettings,
      }),
    ]);
  });

  it('should keep the text of a condition that does not compile', () => {
    const settings = buildLegacySettings({ condition: 'unknownField > 0' });

    expect(
      convert({
        agents: [buildAgent(settings)],
        logicFunctions: [buildLogicFunction(settings)],
      }),
    ).toEqual({
      agentsToUpdate: [],
      logicFunctionsToUpdate: [],
      textConditionOwnerIds: ['agent-id', 'logic-function-id'],
    });
  });

  it('should keep the text of a condition on every object, which names no field', () => {
    expect(
      convert({
        logicFunctions: [
          buildLogicFunction({
            eventName: '*.updated',
            condition: 'isDefined(id)',
          }),
        ],
      }),
    ).toEqual({
      agentsToUpdate: [],
      logicFunctionsToUpdate: [],
      textConditionOwnerIds: ['logic-function-id'],
    });
  });

  it('should leave triggers without a condition or already stored as a tree', () => {
    expect(
      convert({
        agents: [
          buildAgent({
            eventName: 'company.updated',
            conditionTree: RENAMED_CONDITION_TREE,
          }),
        ],
        logicFunctions: [
          buildLogicFunction({ eventName: 'company.created' }),
        ],
      }),
    ).toEqual({
      agentsToUpdate: [],
      logicFunctionsToUpdate: [],
      textConditionOwnerIds: [],
    });
  });
});
