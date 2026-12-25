import { Test } from '@nestjs/testing';

import { ToolCategory } from 'twenty-shared/ai';
import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import { FieldMetadataType } from 'twenty-shared/types';

import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { type ToolIndexEntry } from 'src/engine/core-modules/tool-provider/types/tool-index-entry.type';
import { WorkspaceSchemaCardService } from 'src/engine/core-modules/tool-provider/services/workspace-schema-card.service';
import { buildWorkspaceSchemaCard } from 'src/engine/core-modules/tool-provider/utils/build-workspace-schema-card.util';
import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { addFlatEntityToFlatEntityMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/add-flat-entity-to-flat-entity-maps-or-throw.util';
import { WorkspaceManyOrAllFlatEntityMapsCacheService } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.service';
import { getFlatFieldMetadataOptionMock } from 'src/engine/metadata-modules/flat-field-metadata-option/__mocks__/get-flat-field-metadata-option.mock';
import { type FlatFieldMetadataOption } from 'src/engine/metadata-modules/flat-field-metadata-option/types/flat-field-metadata-option.type';
import { getFlatFieldMetadataMock } from 'src/engine/metadata-modules/flat-field-metadata/__mocks__/get-flat-field-metadata.mock';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { getFlatObjectMetadataMock } from 'src/engine/metadata-modules/flat-object-metadata/__mocks__/get-flat-object-metadata.mock';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { PrincipalPermissionsReadService } from 'src/engine/permissions/principal-permissions-read.service';
import { RecordFieldPermissionsReadService } from 'src/engine/permissions/record-field-permissions-read.service';

const COMPANY_ID = '20202020-0000-4000-8000-000000000001';
const OPPORTUNITY_ID = '20202020-0000-4000-8000-000000000002';
const NOTE_TARGET_ID = '20202020-0000-4000-8000-000000000003';

const buildField = ({
  objectMetadataId,
  name,
}: {
  objectMetadataId: string;
  name: string;
}): FlatFieldMetadata =>
  getFlatFieldMetadataMock({
    universalIdentifier: `${objectMetadataId}-${name}`,
    objectMetadataId,
    type: FieldMetadataType.TEXT,
    name,
  });

const COMPANY_NAME_FIELD = buildField({
  objectMetadataId: COMPANY_ID,
  name: 'name',
});
const COMPANY_SALARY_FIELD = buildField({
  objectMetadataId: COMPANY_ID,
  name: 'salary',
});
const OPPORTUNITY_NAME_FIELD = buildField({
  objectMetadataId: OPPORTUNITY_ID,
  name: 'name',
});

const FLAT_OBJECTS: FlatObjectMetadata[] = [
  getFlatObjectMetadataMock({
    universalIdentifier: COMPANY_ID,
    id: COMPANY_ID,
    nameSingular: 'company',
    labelPlural: 'Companies',
    fieldIds: [COMPANY_NAME_FIELD.id, COMPANY_SALARY_FIELD.id],
    labelIdentifierFieldMetadataId: COMPANY_NAME_FIELD.id,
  }),
  getFlatObjectMetadataMock({
    universalIdentifier: OPPORTUNITY_ID,
    id: OPPORTUNITY_ID,
    nameSingular: 'opportunity',
    labelPlural: 'Opportunities',
    fieldIds: [OPPORTUNITY_NAME_FIELD.id],
  }),
  getFlatObjectMetadataMock({
    universalIdentifier: NOTE_TARGET_ID,
    id: NOTE_TARGET_ID,
    nameSingular: 'noteTarget',
    labelPlural: 'Note Targets',
    isSystem: true,
  }),
];

const buildMaps = <
  TFlatEntity extends
    | FlatObjectMetadata
    | FlatFieldMetadata
    | FlatFieldMetadataOption,
>(
  flatEntities: TFlatEntity[],
): FlatEntityMaps<TFlatEntity> =>
  flatEntities.reduce<FlatEntityMaps<TFlatEntity>>(
    (flatEntityMaps, flatEntity) =>
      addFlatEntityToFlatEntityMapsOrThrow({ flatEntity, flatEntityMaps }),
    createEmptyFlatEntityMaps(),
  );

const buildFindEntry = (objectName: string): ToolIndexEntry => ({
  name: `find_many_${objectName}`,
  label: objectName,
  description: objectName,
  category: ToolCategory.DATABASE_CRUD,
  executionRef: {
    kind: 'database_crud',
    objectNameSingular: objectName,
    operation: 'find_many',
  },
  objectName,
  operation: 'find_many',
});

// only forwarded to the mocked principals resolver
const AUTH_CONTEXT = { type: 'system' } as WorkspaceAuthContext;

describe('WorkspaceSchemaCardService', () => {
  const getOrRecomputeManyOrAllFlatEntityMaps = jest.fn();
  const resolvePermissionsPrincipals = jest.fn();
  const findUnreadableFields = jest.fn();
  let service: WorkspaceSchemaCardService;

  beforeEach(async () => {
    jest.clearAllMocks();
    resolvePermissionsPrincipals.mockResolvedValue({ workspaceId: 'w' });
    findUnreadableFields.mockImplementation(
      async ({ objectMetadataId }: { objectMetadataId: string }) =>
        new Set(
          objectMetadataId === COMPANY_ID ? [COMPANY_SALARY_FIELD.id] : [],
        ),
    );

    getOrRecomputeManyOrAllFlatEntityMaps.mockResolvedValue({
      flatObjectMetadataMaps: buildMaps(FLAT_OBJECTS),
      flatFieldMetadataMaps: buildMaps([
        COMPANY_NAME_FIELD,
        COMPANY_SALARY_FIELD,
        OPPORTUNITY_NAME_FIELD,
      ]),
      flatFieldMetadataOptionMaps: createEmptyFlatEntityMaps(),
    });

    const module = await Test.createTestingModule({
      providers: [
        WorkspaceSchemaCardService,
        {
          provide: WorkspaceManyOrAllFlatEntityMapsCacheService,
          useValue: { getOrRecomputeManyOrAllFlatEntityMaps },
        },
        {
          provide: PrincipalPermissionsReadService,
          useValue: { resolvePermissionsPrincipals },
        },
        {
          provide: RecordFieldPermissionsReadService,
          useValue: { findUnreadableFields },
        },
      ],
    }).compile();

    service = module.get(WorkspaceSchemaCardService);
  });

  it('should list only the objects the catalog can read and leave out unreadable fields', async () => {
    const objects = await service.findQueryableObjects({
      workspaceId: 'workspace-id',
      authContext: AUTH_CONTEXT,
      toolCatalog: [buildFindEntry('company'), buildFindEntry('noteTarget')],
    });

    expect(objects).toEqual([
      {
        nameSingular: 'company',
        labelPlural: 'Companies',
        isSystem: false,
        labelIdentifierFieldName: 'name',
        fields: [
          { name: 'name', type: FieldMetadataType.TEXT, optionValues: [] },
        ],
      },
      {
        nameSingular: 'noteTarget',
        labelPlural: 'Note Targets',
        isSystem: true,
        fields: [],
      },
    ]);
  });

  it('should skip the permission lookup when the catalog reads no object', async () => {
    const objects = await service.findQueryableObjects({
      workspaceId: 'workspace-id',
      authContext: AUTH_CONTEXT,
      toolCatalog: [],
    });

    expect(objects).toEqual([]);
    expect(resolvePermissionsPrincipals).not.toHaveBeenCalled();
  });

  describe('opportunity stage semantics', () => {
    const stages = [
      ['20202020-0bb5-4a6f-a8b2-774bbad21104', 'Customer'],
      ['20202020-8e01-4afd-9c39-d2063097587a', 'New'],
      ['20202020-e685-4671-ac32-26d304dacb6e', 'Screening'],
      ['20202020-dde9-4acc-b5ca-f6531a8ecb4a', 'Meeting'],
      ['20202020-696e-4f6b-91bc-f413e9b2f654', 'Proposal'],
    ].map(([universalIdentifier, label], position) =>
      getFlatFieldMetadataOptionMock({
        universalIdentifier,
        value: label.toUpperCase(),
        label,
        position,
      }),
    );
    const [customer, ...others] = stages;
    const field = getFlatFieldMetadataMock({
      universalIdentifier:
        STANDARD_OBJECTS.opportunity.fields.stage.universalIdentifier,
      objectMetadataId: OPPORTUNITY_ID,
      objectMetadataUniversalIdentifier:
        STANDARD_OBJECTS.opportunity.universalIdentifier,
      name: 'stage',
      type: FieldMetadataType.SELECT,
    });

    const renderStage = async (
      options = stages,
      stage: FlatFieldMetadata = field,
    ) => {
      getOrRecomputeManyOrAllFlatEntityMaps.mockResolvedValueOnce({
        flatObjectMetadataMaps: buildMaps([
          getFlatObjectMetadataMock({
            universalIdentifier: stage.objectMetadataUniversalIdentifier,
            id: OPPORTUNITY_ID,
            nameSingular: 'opportunity',
            labelPlural: 'Opportunities',
            fieldIds: [stage.id],
          }),
        ]),
        flatFieldMetadataMaps: buildMaps([
          {
            ...stage,
            fieldMetadataOptionUniversalIdentifiers: options.map(
              (option) => option.universalIdentifier,
            ),
          },
        ]),
        flatFieldMetadataOptionMaps: buildMaps(options),
      });

      const objects = await service.findQueryableObjects({
        workspaceId: 'workspace-id',
        authContext: AUTH_CONTEXT,
        toolCatalog: [buildFindEntry('opportunity')],
      });

      return buildWorkspaceSchemaCard(objects);
    };

    it('explains the standard won stage independently of option order', async () => {
      expect(await renderStage()).toContain(
        'stage SELECT(CUSTOMER|NEW|SCREENING|MEETING|PROPOSAL) [CUSTOMER means won]',
      );
    });

    it.each([
      ['renamed', { label: 'Existing account' }],
      ['replaced', { universalIdentifier: COMPANY_ID }],
      ['remapped', { value: 'RENEWAL' }],
      ['disabled', { isActive: false }],
    ] as const)('omits the hint if Customer is %s', async (_, change) => {
      const card = await renderStage([{ ...customer, ...change }, ...others]);

      expect(card).toContain('stage SELECT(');
      expect(card).not.toContain('CUSTOMER means won');
    });

    it('omits the hint on custom pipelines with the same option values', async () => {
      expect(
        await renderStage(stages, {
          ...field,
          universalIdentifier: COMPANY_ID,
        }),
      ).not.toContain('CUSTOMER means won');
      expect(
        await renderStage(stages, {
          ...field,
          objectMetadataUniversalIdentifier: COMPANY_ID,
        }),
      ).not.toContain('CUSTOMER means won');
      expect(await renderStage(stages.slice(0, -1))).not.toContain(
        'CUSTOMER means won',
      );
      expect(
        await renderStage([
          ...stages,
          getFlatFieldMetadataOptionMock({
            universalIdentifier: COMPANY_ID,
            value: 'WON',
            position: 5,
          }),
        ]),
      ).not.toContain('CUSTOMER means won');
    });

    it('does not disclose the stage when it is unreadable', async () => {
      findUnreadableFields.mockResolvedValueOnce(new Set([field.id]));

      expect(await renderStage()).not.toContain('CUSTOMER');
    });
  });
});
