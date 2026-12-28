import { Test } from '@nestjs/testing';

import { ToolCategory } from 'twenty-shared/ai';
import { FieldMetadataType, RelationType } from 'twenty-shared/types';

import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { buildWorkspaceSchemaCard } from 'src/engine/core-modules/tool-provider/utils/build-workspace-schema-card.util';
import { type ToolIndexEntry } from 'src/engine/core-modules/tool-provider/types/tool-index-entry.type';
import { WorkspaceSchemaCardService } from 'src/engine/core-modules/tool-provider/services/workspace-schema-card.service';
import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { addFlatEntityToFlatEntityMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/add-flat-entity-to-flat-entity-maps-or-throw.util';
import { WorkspaceManyOrAllFlatEntityMapsCacheService } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.service';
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

const LINK_ID = '20202020-0000-4000-8000-000000000004';
const LINK_FIELDS = [
  getFlatFieldMetadataMock({
    universalIdentifier: 'source-opportunity',
    objectMetadataId: LINK_ID,
    relationTargetObjectMetadataId: OPPORTUNITY_ID,
    name: 'source',
    type: FieldMetadataType.RELATION,
    settings: { relationType: RelationType.MANY_TO_ONE },
  }),
  getFlatFieldMetadataMock({
    universalIdentifier: 'target-company',
    objectMetadataId: LINK_ID,
    relationTargetObjectMetadataId: COMPANY_ID,
    name: 'targetCompany',
    type: FieldMetadataType.MORPH_RELATION,
    settings: { relationType: RelationType.MANY_TO_ONE },
  }),
];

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
  getFlatObjectMetadataMock({
    universalIdentifier: LINK_ID,
    id: LINK_ID,
    nameSingular: 'association',
    labelPlural: 'Associations',
    isSystem: true,
    fieldIds: LINK_FIELDS.map((field) => field.id),
  }),
];

const buildMaps = <TFlatEntity extends FlatObjectMetadata | FlatFieldMetadata>(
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

    const module = await Test.createTestingModule({
      providers: [
        WorkspaceSchemaCardService,
        {
          provide: WorkspaceManyOrAllFlatEntityMapsCacheService,
          useValue: {
            getOrRecomputeManyOrAllFlatEntityMaps: jest.fn().mockResolvedValue({
              flatObjectMetadataMaps: buildMaps(FLAT_OBJECTS),
              flatFieldMetadataMaps: buildMaps([
                COMPANY_NAME_FIELD,
                COMPANY_SALARY_FIELD,
                OPPORTUNITY_NAME_FIELD,
                ...LINK_FIELDS,
              ]),
              flatFieldMetadataOptionMaps: createEmptyFlatEntityMaps(),
            }),
          },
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

  it('shows the join keys only when the caller can query both ends and read the links', async () => {
    const buildCard = async (names: string[]) =>
      buildWorkspaceSchemaCard(
        await service.findQueryableObjects({
          workspaceId: 'workspace-id',
          authContext: AUTH_CONTEXT,
          toolCatalog: names.map(buildFindEntry),
        }),
      );

    const names = ['opportunity', 'company', 'association'];

    expect(await buildCard(names)).toContain(
      'association: sourceId → opportunity, targetCompanyId → company',
    );
    expect(await buildCard(['opportunity', 'association'])).not.toContain(
      'targetCompanyId',
    );
    expect(await buildCard(['company', 'association'])).not.toContain(
      'sourceId',
    );
    findUnreadableFields.mockResolvedValue(new Set([LINK_FIELDS[1].id]));
    expect(await buildCard(names)).not.toContain('targetCompanyId');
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
});
