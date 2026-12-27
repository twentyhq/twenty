import {
  FieldMetadataType,
  RelationType,
  StepLogicalOperator,
  ViewFilterOperand,
} from 'twenty-shared/types';

import { AutomatedTriggerType } from 'src/engine/core-modules/workflow/enums/automated-trigger-type.enum';
import { type CachedWorkflowAutomatedTrigger } from 'src/engine/core-modules/workflow/types/workflow-automated-trigger-maps.type';
import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { addFlatEntityToFlatEntityMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/add-flat-entity-to-flat-entity-maps-or-throw.util';
import { getFlatFieldMetadataMock } from 'src/engine/metadata-modules/flat-field-metadata/__mocks__/get-flat-field-metadata.mock';
import { getFlatObjectMetadataMock } from 'src/engine/metadata-modules/flat-object-metadata/__mocks__/get-flat-object-metadata.mock';
import {
  type AutomatedTriggerSettings,
  type TriggerFilterSettings,
} from 'src/modules/workflow/workflow-trigger/automated-trigger/constants/automated-trigger-settings';
import { collectWorkflowTriggers } from 'src/modules/workflow/workflow-trigger/utils/collect-workflow-triggers.util';

const APPLICATION_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';

const FILTER: TriggerFilterSettings = {
  stepFilterGroups: [
    { id: 'filter-group-id', logicalOperator: StepLogicalOperator.AND },
  ],
  stepFilters: [
    {
      id: 'filter-id',
      type: 'string',
      stepOutputKey: '{{trigger.properties.after.name}}',
      operand: ViewFilterOperand.IS,
      value: 'Alice',
      stepFilterGroupId: 'filter-group-id',
    },
  ],
};

const buildCachedTrigger = (
  type: AutomatedTriggerType,
  settings: AutomatedTriggerSettings,
): CachedWorkflowAutomatedTrigger => ({
  workflowId: 'workflow-id',
  coreWorkflowVersionId: 'workflow-version-id',
  applicationId: APPLICATION_ID,
  type,
  settings,
});

const NAME_FIELD = getFlatFieldMetadataMock({
  id: 'person-name-id',
  universalIdentifier: 'person-name',
  objectMetadataId: 'person-id',
  type: FieldMetadataType.TEXT,
  name: 'name',
});
const COMPANY_FIELD = getFlatFieldMetadataMock<FieldMetadataType.RELATION>({
  id: 'person-company-id',
  universalIdentifier: 'person-company',
  objectMetadataId: 'person-id',
  type: FieldMetadataType.RELATION,
  name: 'company',
  relationTargetObjectMetadataId: 'company-id',
  settings: { relationType: RelationType.MANY_TO_ONE },
  relationTargetObjectMetadataUniversalIdentifier: 'company',
  universalSettings: { relationType: RelationType.MANY_TO_ONE },
});
const PERSON = getFlatObjectMetadataMock({
  id: 'person-id',
  universalIdentifier: 'person',
  nameSingular: 'person',
  fieldIds: [NAME_FIELD.id, COMPANY_FIELD.id],
});

const flatObjectMetadataMaps = addFlatEntityToFlatEntityMapsOrThrow({
  flatEntity: PERSON,
  flatEntityMaps: createEmptyFlatEntityMaps(),
});
const flatFieldMetadataMaps = addFlatEntityToFlatEntityMapsOrThrow({
  flatEntity: COMPANY_FIELD,
  flatEntityMaps: addFlatEntityToFlatEntityMapsOrThrow({
    flatEntity: NAME_FIELD,
    flatEntityMaps: createEmptyFlatEntityMaps(),
  }),
});

const collectTriggersOfWorkflows = (
  byWorkflowId: Record<string, CachedWorkflowAutomatedTrigger>,
) =>
  collectWorkflowTriggers({
    workflowAutomatedTriggerMaps: { byWorkflowId },
    flatObjectMetadataMaps,
    flatFieldMetadataMaps,
  });

const collectTriggersOf = (cachedTrigger: CachedWorkflowAutomatedTrigger) =>
  collectTriggersOfWorkflows({ [cachedTrigger.workflowId]: cachedTrigger });

const collectDatabaseEventSettings = (settings: AutomatedTriggerSettings) =>
  collectTriggersOf(
    buildCachedTrigger(AutomatedTriggerType.DATABASE_EVENT, settings),
  ).map((trigger) => trigger.settings);

const EXPECTED_TRIGGER_BASE = {
  universalIdentifier: 'workflow-id',
  applicationId: APPLICATION_ID,
  target: {
    type: 'WORKFLOW',
    workflowId: 'workflow-id',
    coreWorkflowVersionId: 'workflow-version-id',
  },
};

describe('collectWorkflowTriggers', () => {
  it('should return no trigger for a workspace without automated workflows', () => {
    expect(collectTriggersOfWorkflows({})).toEqual([]);
  });

  it('should collect a cron trigger with its pattern', () => {
    expect(
      collectTriggersOf(
        buildCachedTrigger(AutomatedTriggerType.CRON, {
          pattern: '0 * * * *',
        }),
      ),
    ).toEqual([
      {
        ...EXPECTED_TRIGGER_BASE,
        type: 'CRON',
        settings: { pattern: '0 * * * *' },
      },
    ]);
  });

  it('should collect a database event trigger by the ids of its object and watched fields, keeping its filter', () => {
    expect(
      collectTriggersOf(
        buildCachedTrigger(AutomatedTriggerType.DATABASE_EVENT, {
          eventName: 'person.updated',
          fields: ['name', 'companyId'],
          filter: FILTER,
        }),
      ),
    ).toEqual([
      {
        ...EXPECTED_TRIGGER_BASE,
        type: 'DATABASE_EVENT',
        settings: {
          objectMetadataId: 'person-id',
          action: 'updated',
          watchedFieldMetadataIds: [NAME_FIELD.id, COMPANY_FIELD.id],
          filter: FILTER,
        },
      },
    ]);
  });

  it.each<[string, AutomatedTriggerSettings, object[]]>([
    [
      'every field',
      { eventName: 'person.created' },
      [{ objectMetadataId: 'person-id', action: 'created' }],
    ],
    [
      'any action',
      { eventName: 'person.*' },
      [{ objectMetadataId: 'person-id' }],
    ],
    ['any object', { eventName: '*.deleted' }, [{ action: 'deleted' }]],
    [
      'fields on an action that lists none',
      { eventName: 'person.created', fields: ['name'] },
      [{ objectMetadataId: 'person-id', action: 'created' }],
    ],
    [
      'a field that is gone next to one that is not',
      { eventName: 'person.updated', fields: ['name', 'gone'] },
      [
        {
          objectMetadataId: 'person-id',
          action: 'updated',
          watchedFieldMetadataIds: [NAME_FIELD.id],
        },
      ],
    ],
    [
      'only fields that are gone',
      { eventName: 'person.updated', fields: ['gone'] },
      [],
    ],
    ['an object that is gone', { eventName: 'pet.created' }, []],
    ['an action that does not exist', { eventName: 'person.archived' }, []],
  ])(
    'should collect a database event trigger on %s',
    (_description, settings, expectedSettings) => {
      expect(collectDatabaseEventSettings(settings)).toEqual(
        expectedSettings.map((expected) => ({
          ...expected,
          filter: undefined,
        })),
      );
    },
  );

  it('should collect an app event trigger with its connection and filter', () => {
    expect(
      collectTriggersOf(
        buildCachedTrigger(AutomatedTriggerType.APP_EVENT, {
          eventUniversalIdentifier: 'event-universal-identifier',
          connectedAccountId: 'connected-account-id',
          filter: FILTER,
        }),
      ),
    ).toEqual([
      {
        ...EXPECTED_TRIGGER_BASE,
        type: 'APP_EVENT',
        settings: {
          eventUniversalIdentifier: 'event-universal-identifier',
          connectedAccountId: 'connected-account-id',
          filter: FILTER,
        },
      },
    ]);
  });

  it('should collect one trigger per workflow', () => {
    expect(
      collectTriggersOfWorkflows({
        'workflow-id': buildCachedTrigger(AutomatedTriggerType.CRON, {
          pattern: '0 * * * *',
        }),
        'other-workflow-id': {
          ...buildCachedTrigger(AutomatedTriggerType.APP_EVENT, {
            eventUniversalIdentifier: 'event-universal-identifier',
          }),
          workflowId: 'other-workflow-id',
        },
      }).map(({ universalIdentifier, type }) => ({
        universalIdentifier,
        type,
      })),
    ).toEqual([
      { universalIdentifier: 'workflow-id', type: 'CRON' },
      { universalIdentifier: 'other-workflow-id', type: 'APP_EVENT' },
    ]);
  });
});
