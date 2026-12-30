import assert from 'node:assert';

import { Test } from '@nestjs/testing';

import { FieldMetadataType, RelationType } from 'twenty-shared/types';

import type { ObjectRecordEvent } from 'twenty-shared/database-events';

import { getFlatApplicationMock } from 'src/engine/core-modules/application/__mocks__/get-flat-application.mock';
import { CoreEntityCacheService } from 'src/engine/core-entity-cache/services/core-entity-cache.service';
import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { addFlatEntityToFlatEntityMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/add-flat-entity-to-flat-entity-maps-or-throw.util';
import { getFlatFieldMetadataMock } from 'src/engine/metadata-modules/flat-field-metadata/__mocks__/get-flat-field-metadata.mock';
import { getFlatObjectMetadataMock } from 'src/engine/metadata-modules/flat-object-metadata/__mocks__/get-flat-object-metadata.mock';
import { buildValidationRuleFieldDescriptors } from 'src/engine/metadata-modules/validation-rule/utils/build-validation-rule-field-descriptors.util';
import { compileValidationRuleTree } from 'src/engine/metadata-modules/validation-rule/utils/compile-validation-rule-tree.util';
import { PrincipalPermissionsReadService } from 'src/engine/permissions/principal-permissions-read.service';
import { RecordFieldPermissionsReadService } from 'src/engine/permissions/record-field-permissions-read.service';
import { WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { DatabaseEventTriggerConditionService } from 'src/engine/workspace-event-emitter/services/database-event-trigger-condition.service';

const COMPANY_FIELD = getFlatFieldMetadataMock<FieldMetadataType.RELATION>({
  id: 'opportunity-company-id',
  universalIdentifier: 'opportunity-company',
  objectMetadataId: 'opportunity-id',
  type: FieldMetadataType.RELATION,
  name: 'company',
  relationTargetObjectMetadataId: 'company-id',
  settings: { relationType: RelationType.MANY_TO_ONE },
  relationTargetObjectMetadataUniversalIdentifier: 'company',
  universalSettings: { relationType: RelationType.MANY_TO_ONE },
});
const EMPLOYEES_FIELD = getFlatFieldMetadataMock({
  id: 'company-employees-id',
  universalIdentifier: 'company-employees',
  objectMetadataId: 'company-id',
  type: FieldMetadataType.NUMBER,
  name: 'employees',
});

const OPPORTUNITY = getFlatObjectMetadataMock({
  id: 'opportunity-id',
  universalIdentifier: 'opportunity',
  nameSingular: 'opportunity',
  fieldIds: [COMPANY_FIELD.id],
});
const COMPANY = getFlatObjectMetadataMock({
  id: 'company-id',
  universalIdentifier: 'company',
  nameSingular: 'company',
  fieldIds: [EMPLOYEES_FIELD.id],
});

const flatFieldMetadataMaps = addFlatEntityToFlatEntityMapsOrThrow({
  flatEntity: EMPLOYEES_FIELD,
  flatEntityMaps: addFlatEntityToFlatEntityMapsOrThrow({
    flatEntity: COMPANY_FIELD,
    flatEntityMaps: createEmptyFlatEntityMaps(),
  }),
});
const flatObjectMetadataMaps = addFlatEntityToFlatEntityMapsOrThrow({
  flatEntity: COMPANY,
  flatEntityMaps: addFlatEntityToFlatEntityMapsOrThrow({
    flatEntity: OPPORTUNITY,
    flatEntityMaps: createEmptyFlatEntityMaps(),
  }),
});

const buildService = async ({
  hiddenFieldIds = [],
  unreadableFieldIds = [],
}: {
  hiddenFieldIds?: string[];
  unreadableFieldIds?: string[];
}) => {
  const find = jest.fn().mockResolvedValue([{ id: 'big', employees: 500 }]);
  const executeInWorkspaceContext = jest.fn((run: () => unknown) => run());

  const module = await Test.createTestingModule({
    providers: [
      DatabaseEventTriggerConditionService,
      {
        provide: WorkspaceCacheService,
        useValue: {
          getOrRecompute: jest.fn().mockResolvedValue({
            flatObjectMetadataMaps,
            flatFieldMetadataMaps,
          }),
        },
      },
      {
        provide: CoreEntityCacheService,
        useValue: { get: jest.fn().mockResolvedValue({ id: 'workspace-id' }) },
      },
      {
        provide: WorkspaceOrmManager,
        useValue: {
          executeInWorkspaceContext,
          getRepository: jest.fn().mockReturnValue({ find }),
        },
      },
      {
        provide: PrincipalPermissionsReadService,
        useValue: {
          resolvePermissionsPrincipals: jest.fn().mockResolvedValue({}),
        },
      },
      {
        provide: RecordFieldPermissionsReadService,
        useValue: {
          findUnreadableFields: jest
            .fn()
            .mockResolvedValue(new Set(unreadableFieldIds)),
          buildUnreadableFieldsSQLConditions: jest
            .fn()
            .mockResolvedValue(
              hiddenFieldIds.length > 0
                ? [{ fieldMetadataIds: hiddenFieldIds }]
                : [],
            ),
        },
      },
    ],
  }).compile();

  return {
    service: module.get(DatabaseEventTriggerConditionService),
    find,
    executeInWorkspaceContext,
  };
};

const compileConditionTreeOrThrow = (expression: string) => {
  const compilation = compileValidationRuleTree({
    expression,
    fields: buildValidationRuleFieldDescriptors({
      objectMetadataId: OPPORTUNITY.id,
      flatObjectMetadataMaps,
      flatFieldMetadataMaps,
    }),
  });

  assert(compilation.isValid, `"${expression}" does not compile`);

  return compilation.tree;
};

const APPLICATION = getFlatApplicationMock({ id: 'application-id' });

const BIG_COMPANY_EVENT: ObjectRecordEvent = {
  eventId: 'event-1',
  recordId: 'opportunity-1',
  properties: { after: { companyId: 'big' } },
};

const filterBigCompanyEvent = (service: DatabaseEventTriggerConditionService) =>
  service.filterMatchingEvents({
    workspaceId: 'workspace-id',
    objectMetadata: OPPORTUNITY,
    events: [BIG_COMPANY_EVENT],
    eventName: 'opportunity.created',
    conditionTree: compileConditionTreeOrThrow('company.employees > 100'),
    application: APPLICATION,
    agentId: 'agent-id',
  });

describe('DatabaseEventTriggerConditionService', () => {
  it('reads related fields as the trigger owner', async () => {
    const { service, find, executeInWorkspaceContext } = await buildService({});

    expect(await filterBigCompanyEvent(service)).toEqual({
      events: [BIG_COMPANY_EVENT],
      conditionErrorMessage: undefined,
    });
    expect(find).toHaveBeenCalledWith(
      expect.objectContaining({ select: ['id', 'employees'] }),
    );
    expect(executeInWorkspaceContext).toHaveBeenCalledWith(
      expect.any(Function),
      expect.objectContaining({
        type: 'application',
        application: APPLICATION,
        agentId: 'agent-id',
      }),
    );
  });

  it('matches every event of a trigger that watches nothing and has no condition', async () => {
    const { service } = await buildService({});

    expect(
      await service.filterMatchingEvents({
        workspaceId: 'workspace-id',
        objectMetadata: OPPORTUNITY,
        events: [BIG_COMPANY_EVENT],
        eventName: 'opportunity.created',
        application: APPLICATION,
      }),
    ).toEqual({ events: [BIG_COMPANY_EVENT] });
  });

  describe('watched fields', () => {
    const buildUpdateEvent = (updatedFields: string[]): ObjectRecordEvent => ({
      eventId: 'event-2',
      recordId: 'opportunity-1',
      properties: { updatedFields, before: {}, after: {}, diff: {} },
    });
    const filterUpdateEvents = async ({
      watchedFieldMetadataIds,
      events,
    }: {
      watchedFieldMetadataIds: string[];
      events: ObjectRecordEvent[];
    }) => {
      const { service } = await buildService({});

      return service.filterMatchingEvents({
        workspaceId: 'workspace-id',
        objectMetadata: OPPORTUNITY,
        events,
        eventName: 'opportunity.updated',
        watchedFieldMetadataIds,
        application: APPLICATION,
      });
    };

    it('keeps the updates of a watched field, which a relation lists by its join column', async () => {
      const companyUpdate = buildUpdateEvent(['companyId']);

      expect(
        await filterUpdateEvents({
          watchedFieldMetadataIds: [COMPANY_FIELD.id],
          events: [companyUpdate, buildUpdateEvent(['name'])],
        }),
      ).toEqual({ events: [companyUpdate], conditionErrorMessage: undefined });
    });

    const UNRESOLVED_WATCHED_FIELDS = [
      ['a field that is gone', 'deleted-field-id'],
      ['a field of another object', EMPLOYEES_FIELD.id],
    ];

    it.each(UNRESOLVED_WATCHED_FIELDS)(
      'keeps watching the other fields when it also watches %s',
      async (_, fieldMetadataId) => {
        const companyUpdate = buildUpdateEvent(['companyId']);

        expect(
          await filterUpdateEvents({
            watchedFieldMetadataIds: [COMPANY_FIELD.id, fieldMetadataId],
            events: [companyUpdate, buildUpdateEvent(['name'])],
          }),
        ).toEqual({
          events: [companyUpdate],
          conditionErrorMessage: undefined,
        });
      },
    );

    it.each(UNRESOLVED_WATCHED_FIELDS)(
      'matches nothing when it only watches %s',
      async (_, fieldMetadataId) => {
        expect(
          await filterUpdateEvents({
            watchedFieldMetadataIds: [fieldMetadataId],
            events: [buildUpdateEvent(['companyId'])],
          }),
        ).toEqual({ events: [] });
      },
    );
  });

  describe('legacy settings', () => {
    const NAME_UPDATE: ObjectRecordEvent = {
      eventId: 'event-3',
      recordId: 'opportunity-1',
      properties: {
        updatedFields: ['name'],
        before: { companyId: 'big' },
        after: { companyId: 'big' },
        diff: {},
      },
    };
    const COMPANY_UPDATE: ObjectRecordEvent = {
      eventId: 'event-4',
      recordId: 'opportunity-2',
      properties: {
        updatedFields: ['companyId'],
        before: { companyId: 'small' },
        after: { companyId: 'big' },
        diff: {},
      },
    };
    const filterUpdateEvents = async (
      settings: Parameters<
        DatabaseEventTriggerConditionService['filterEventsMatchingLegacySettings']
      >[0]['settings'],
    ) => {
      const { service } = await buildService({});

      return service.filterEventsMatchingLegacySettings({
        settings,
        workspaceId: 'workspace-id',
        objectMetadata: OPPORTUNITY,
        events: [NAME_UPDATE, COMPANY_UPDATE],
        eventName: 'opportunity.updated',
        application: APPLICATION,
      });
    };

    it('keeps the updates of the fields the settings name', async () => {
      expect(
        await filterUpdateEvents({ updatedFields: ['companyId'] }),
      ).toEqual({ events: [COMPANY_UPDATE] });
    });

    it('evaluates the condition the settings store as text', async () => {
      expect(
        await filterUpdateEvents({
          updatedFields: ['companyId', 'name'],
          condition: 'company.employees > 100',
        }),
      ).toEqual({
        events: [NAME_UPDATE, COMPANY_UPDATE],
        conditionErrorMessage: undefined,
      });
    });

    it('matches nothing and says why when the stored condition does not compile', async () => {
      expect(
        await filterUpdateEvents({ condition: 'unknownField > 100' }),
      ).toEqual({
        events: [],
        conditionErrorMessage: expect.any(String),
      });
    });
  });

  it.each([
    ['hidden on some records', { hiddenFieldIds: [EMPLOYEES_FIELD.id] }],
    ['unreadable', { unreadableFieldIds: [EMPLOYEES_FIELD.id] }],
  ])(
    'matches nothing when a related field is %s for the trigger',
    async (_, permissions) => {
      const { service, find } = await buildService(permissions);

      expect(await filterBigCompanyEvent(service)).toEqual({
        events: [],
        conditionErrorMessage:
          'The condition reads "company.employees", which this trigger cannot always see',
      });
      expect(find).not.toHaveBeenCalled();
    },
  );
});
