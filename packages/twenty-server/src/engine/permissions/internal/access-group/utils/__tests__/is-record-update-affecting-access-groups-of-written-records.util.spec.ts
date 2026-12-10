import {
  FieldMetadataType,
  RelationType,
  type RowLevelPermissionPredicate,
  type RowLevelPermissionPredicateGroup,
  RowLevelPermissionPredicateGroupLogicalOperator,
  RowLevelPermissionPredicateOperand,
} from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { addFlatEntityToFlatEntityMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/add-flat-entity-to-flat-entity-maps-or-throw.util';
import { getFlatFieldMetadataMock } from 'src/engine/metadata-modules/flat-field-metadata/__mocks__/get-flat-field-metadata.mock';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { getFlatObjectMetadataMock } from 'src/engine/metadata-modules/flat-object-metadata/__mocks__/get-flat-object-metadata.mock';
import { isRecordUpdateAffectingAccessGroupsOfWrittenRecords } from 'src/engine/permissions/internal/access-group/utils/is-record-update-affecting-access-groups-of-written-records.util';
import { findAccessGroupValueLookups } from 'src/engine/permissions/internal/access-group/value-lookup/utils/find-access-group-value-lookups.util';
import { type ResolvedRelatedRecordPath } from 'src/engine/permissions/internal/related-record-path/types/resolved-related-record-path.type';
import { type RoleRecordsPermissions } from 'src/engine/permissions/types/role-records-permissions.type';

jest.mock(
  'src/engine/permissions/internal/access-group/value-lookup/utils/find-access-group-value-lookups.util',
  () => ({
    findAccessGroupValueLookups: jest.fn(
      jest.requireActual(
        'src/engine/permissions/internal/access-group/value-lookup/utils/find-access-group-value-lookups.util',
      ).findAccessGroupValueLookups,
    ),
  }),
);

const ROLE_ID = 'role-id';
const OPPORTUNITY_OBJECT_METADATA_ID = 'opportunity';
const COMPANY_OBJECT_METADATA_ID = 'company';
const TARGET_MORPH_ID = 'target-morph-id';

const buildFlatFieldMetadata = (
  overrides: Pick<FlatFieldMetadata, 'id' | 'type'> &
    Partial<FlatFieldMetadata>,
): FlatFieldMetadata =>
  getFlatFieldMetadataMock({
    universalIdentifier: overrides.id,
    objectMetadataId: OPPORTUNITY_OBJECT_METADATA_ID,
    name: overrides.id,
    ...overrides,
  });

const buildManyToOneRelationFlatFieldMetadata = ({
  id,
  type = FieldMetadataType.RELATION,
  morphId = null,
}: {
  id: string;
  type?: FieldMetadataType.RELATION | FieldMetadataType.MORPH_RELATION;
  morphId?: string | null;
}): FlatFieldMetadata =>
  buildFlatFieldMetadata({
    id,
    type,
    morphId,
    relationTargetObjectMetadataId: COMPANY_OBJECT_METADATA_ID,
    relationTargetFieldMetadataId: `${id}-inverse`,
    settings: {
      relationType: RelationType.MANY_TO_ONE,
      joinColumnName: `${id}Id`,
    },
  });

const OPPORTUNITY_FLAT_FIELD_METADATAS = [
  buildFlatFieldMetadata({ id: 'name', type: FieldMetadataType.TEXT }),
  buildFlatFieldMetadata({ id: 'stage', type: FieldMetadataType.SELECT }),
  buildFlatFieldMetadata({ id: 'amount', type: FieldMetadataType.CURRENCY }),
  buildFlatFieldMetadata({ id: 'score', type: FieldMetadataType.NUMBER }),
  buildFlatFieldMetadata({
    id: 'closeDate',
    type: FieldMetadataType.DATE_TIME,
  }),
  buildFlatFieldMetadata({
    id: 'searchVector',
    type: FieldMetadataType.TS_VECTOR,
  }),
  buildManyToOneRelationFlatFieldMetadata({ id: 'owner' }),
  buildManyToOneRelationFlatFieldMetadata({ id: 'company' }),
  buildManyToOneRelationFlatFieldMetadata({
    id: 'targetPerson',
    type: FieldMetadataType.MORPH_RELATION,
    morphId: TARGET_MORPH_ID,
  }),
  buildManyToOneRelationFlatFieldMetadata({
    id: 'targetCompany',
    type: FieldMetadataType.MORPH_RELATION,
    morphId: TARGET_MORPH_ID,
  }),
];
const COMPANY_INDUSTRY_FLAT_FIELD_METADATA = buildFlatFieldMetadata({
  id: 'industry',
  type: FieldMetadataType.TEXT,
  objectMetadataId: COMPANY_OBJECT_METADATA_ID,
});

const OPPORTUNITY_FLAT_OBJECT_METADATA = getFlatObjectMetadataMock({
  id: OPPORTUNITY_OBJECT_METADATA_ID,
  universalIdentifier: OPPORTUNITY_OBJECT_METADATA_ID,
  fieldIds: OPPORTUNITY_FLAT_FIELD_METADATAS.map(({ id }) => id),
});
const COMPANY_FLAT_OBJECT_METADATA = getFlatObjectMetadataMock({
  id: COMPANY_OBJECT_METADATA_ID,
  universalIdentifier: COMPANY_OBJECT_METADATA_ID,
  fieldIds: [COMPANY_INDUSTRY_FLAT_FIELD_METADATA.id],
});

const flatObjectMetadataMaps = [
  OPPORTUNITY_FLAT_OBJECT_METADATA,
  COMPANY_FLAT_OBJECT_METADATA,
].reduce(
  (flatEntityMaps, flatEntity) =>
    addFlatEntityToFlatEntityMapsOrThrow({ flatEntity, flatEntityMaps }),
  createEmptyFlatEntityMaps(),
);
const flatFieldMetadataMaps = [
  ...OPPORTUNITY_FLAT_FIELD_METADATAS,
  COMPANY_INDUSTRY_FLAT_FIELD_METADATA,
].reduce(
  (flatEntityMaps, flatEntity) =>
    addFlatEntityToFlatEntityMapsOrThrow({ flatEntity, flatEntityMaps }),
  createEmptyFlatEntityMaps(),
);

const buildRowLevelPermissionPredicate = (
  overrides: Pick<RowLevelPermissionPredicate, 'fieldMetadataId'> &
    Partial<RowLevelPermissionPredicate>,
): RowLevelPermissionPredicate => ({
  id: `${overrides.fieldMetadataId}-predicate`,
  objectMetadataId: OPPORTUNITY_OBJECT_METADATA_ID,
  relationFieldMetadataId: null,
  operand: RowLevelPermissionPredicateOperand.IS,
  value: 'value',
  subFieldName: null,
  rowLevelPermissionPredicateGroupId: null,
  workspaceMemberFieldMetadataId: null,
  workspaceMemberSubFieldName: null,
  roleId: ROLE_ID,
  ...overrides,
});

const NESTED_OR_ROW_LEVEL_PERMISSION_PREDICATE_GROUP: RowLevelPermissionPredicateGroup =
  {
    id: 'nested-group-id',
    parentRowLevelPermissionPredicateGroupId: null,
    logicalOperator: RowLevelPermissionPredicateGroupLogicalOperator.OR,
    objectMetadataId: OPPORTUNITY_OBJECT_METADATA_ID,
    positionInRowLevelPermissionPredicateGroup: null,
    canReadRecords: true,
    canUpdateRecords: false,
    canSoftDeleteRecords: false,
    canDestroyRecords: false,
    roleId: ROLE_ID,
  };

const OPPORTUNITY_ROW_LEVEL_PERMISSION_PREDICATES = [
  buildRowLevelPermissionPredicate({
    fieldMetadataId: 'stage',
    rowLevelPermissionPredicateGroupId:
      NESTED_OR_ROW_LEVEL_PERMISSION_PREDICATE_GROUP.id,
  }),
  buildRowLevelPermissionPredicate({
    fieldMetadataId: 'amount',
    subFieldName: 'currencyCode',
  }),
  buildRowLevelPermissionPredicate({
    fieldMetadataId: 'owner',
    value: null,
    workspaceMemberFieldMetadataId: 'workspace-member-id-field-id',
  }),
];

const COMPANY_TO_OPPORTUNITY_RESOLVED_RELATED_RECORD_PATH: ResolvedRelatedRecordPath =
  {
    isInherent: false,
    sourceFlatObjectMetadata: COMPANY_FLAT_OBJECT_METADATA,
    targetObjectMetadataId: OPPORTUNITY_OBJECT_METADATA_ID,
    hops: [
      {
        flatObjectMetadata: COMPANY_FLAT_OBJECT_METADATA,
        relationFieldMetadataId: 'company-inverse',
        sourceColumnName: 'id',
        targetColumnName: 'companyId',
      },
    ],
  };

const buildObjectRecordsPermissionsWithRowLevelPermissionRule = (
  rowLevelPermissionPredicates: RowLevelPermissionPredicate[],
): RoleRecordsPermissions['objects'][string] => ({
  canCreateAllRecords: false,
  canReadAllRecords: false,
  canUpdateAllRecords: false,
  canSoftDeleteAllRecords: false,
  canDestroyAllRecords: false,
  unreadableFields: [],
  uneditableFields: [],
  rowLevelRecordsPermissions: [
    {
      ruleId: 'rule-id',
      canCreateRecords: false,
      canReadRecords: true,
      canUpdateRecords: false,
      canSoftDeleteRecords: false,
      canDestroyRecords: false,
      predicates: rowLevelPermissionPredicates,
      predicateGroups: [NESTED_OR_ROW_LEVEL_PERMISSION_PREDICATE_GROUP],
      unreadableFields: [],
      uneditableFields: [],
    },
  ],
});

const isOpportunityUpdateAffectingAccessGroupsOfWrittenRecords = ({
  updatedColumnNames,
  rowLevelPermissionPredicates,
  resolvedRelatedRecordPaths = [],
}: {
  updatedColumnNames: string[];
  rowLevelPermissionPredicates?: RowLevelPermissionPredicate[];
  resolvedRelatedRecordPaths?: ResolvedRelatedRecordPath[];
}) =>
  isRecordUpdateAffectingAccessGroupsOfWrittenRecords({
    updatedColumnNames,
    objectMetadataId: OPPORTUNITY_OBJECT_METADATA_ID,
    metadataMaps: {
      featureFlagsMap: {},
      flatObjectMetadataMaps,
      flatFieldMetadataMaps,
      flatFieldMetadataOptionMaps: createEmptyFlatEntityMaps(),
      resolvedRelatedRecordPaths,
      rolesPermissions: {
        [ROLE_ID]: {
          canReadAllRecords: false,
          canUpdateAllRecords: false,
          canSoftDeleteAllRecords: false,
          canDestroyAllRecords: false,
          objects: {
            [COMPANY_OBJECT_METADATA_ID]:
              buildObjectRecordsPermissionsWithRowLevelPermissionRule([]),
            ...(isDefined(rowLevelPermissionPredicates)
              ? {
                  [OPPORTUNITY_OBJECT_METADATA_ID]:
                    buildObjectRecordsPermissionsWithRowLevelPermissionRule(
                      rowLevelPermissionPredicates,
                    ),
                }
              : {}),
          },
        },
      },
    },
  });

describe('isRecordUpdateAffectingAccessGroupsOfWrittenRecords', () => {
  it('should be affected by a column a rule predicate reads', () => {
    expect(
      isOpportunityUpdateAffectingAccessGroupsOfWrittenRecords({
        updatedColumnNames: ['stage'],
        rowLevelPermissionPredicates:
          OPPORTUNITY_ROW_LEVEL_PERMISSION_PREDICATES,
      }),
    ).toBe(true);
    expect(
      isOpportunityUpdateAffectingAccessGroupsOfWrittenRecords({
        updatedColumnNames: ['amountCurrencyCode'],
        rowLevelPermissionPredicates:
          OPPORTUNITY_ROW_LEVEL_PERMISSION_PREDICATES,
      }),
    ).toBe(true);
    expect(
      isOpportunityUpdateAffectingAccessGroupsOfWrittenRecords({
        updatedColumnNames: ['name', 'ownerId'],
        rowLevelPermissionPredicates:
          OPPORTUNITY_ROW_LEVEL_PERMISSION_PREDICATES,
      }),
    ).toBe(true);
  });

  it('should be affected by a column an access group value lookup reads', () => {
    jest.mocked(findAccessGroupValueLookups).mockReturnValueOnce([
      {
        type: 'RLS_LITERAL_VALUE',
        ruleShapeHash: 'rule-shape-hash',
        keys: [{ memberFieldKey: null, columnName: 'name', relationHop: null }],
        residualRule: { predicates: [], predicateGroups: [] },
        residualMemberFieldKeys: [],
      },
    ]);

    expect(
      isOpportunityUpdateAffectingAccessGroupsOfWrittenRecords({
        updatedColumnNames: ['name'],
      }),
    ).toBe(true);
  });

  it('should be affected by the join column of a predicate evaluated through a relation', () => {
    expect(
      isOpportunityUpdateAffectingAccessGroupsOfWrittenRecords({
        updatedColumnNames: ['companyId'],
        rowLevelPermissionPredicates: [
          buildRowLevelPermissionPredicate({
            fieldMetadataId: COMPANY_INDUSTRY_FLAT_FIELD_METADATA.id,
            relationFieldMetadataId: 'company',
          }),
        ],
      }),
    ).toBe(true);
  });

  it('should be affected by the join column of a related record path feeding its access', () => {
    expect(
      isOpportunityUpdateAffectingAccessGroupsOfWrittenRecords({
        updatedColumnNames: ['companyId'],
        resolvedRelatedRecordPaths: [
          COMPANY_TO_OPPORTUNITY_RESOLVED_RELATED_RECORD_PATH,
        ],
      }),
    ).toBe(true);
  });

  it('should be affected by deletedAt and by a formula column a rule reads', () => {
    expect(
      isOpportunityUpdateAffectingAccessGroupsOfWrittenRecords({
        updatedColumnNames: ['deletedAt'],
      }),
    ).toBe(true);
    expect(
      isOpportunityUpdateAffectingAccessGroupsOfWrittenRecords({
        updatedColumnNames: ['name', 'score'],
        rowLevelPermissionPredicates: [
          buildRowLevelPermissionPredicate({ fieldMetadataId: 'score' }),
        ],
      }),
    ).toBe(true);
  });

  it('should be affected by every join column of a morph relation a rule reads', () => {
    expect(
      isOpportunityUpdateAffectingAccessGroupsOfWrittenRecords({
        updatedColumnNames: ['targetCompanyId'],
        rowLevelPermissionPredicates: [
          buildRowLevelPermissionPredicate({ fieldMetadataId: 'targetPerson' }),
        ],
      }),
    ).toBe(true);
  });

  it('should be affected by any column when a rule reads the current time or a generated column', () => {
    expect(
      isOpportunityUpdateAffectingAccessGroupsOfWrittenRecords({
        updatedColumnNames: ['name'],
        rowLevelPermissionPredicates: [
          buildRowLevelPermissionPredicate({
            fieldMetadataId: 'closeDate',
            operand: RowLevelPermissionPredicateOperand.IS_IN_PAST,
          }),
        ],
      }),
    ).toBe(true);
    expect(
      isOpportunityUpdateAffectingAccessGroupsOfWrittenRecords({
        updatedColumnNames: ['name'],
        rowLevelPermissionPredicates: [
          buildRowLevelPermissionPredicate({
            fieldMetadataId: 'searchVector',
            operand: RowLevelPermissionPredicateOperand.VECTOR_SEARCH,
          }),
        ],
      }),
    ).toBe(true);
  });

  it('should not be affected by a column nothing reads', () => {
    expect(
      isOpportunityUpdateAffectingAccessGroupsOfWrittenRecords({
        updatedColumnNames: ['name'],
        rowLevelPermissionPredicates: [
          ...OPPORTUNITY_ROW_LEVEL_PERMISSION_PREDICATES,
          buildRowLevelPermissionPredicate({
            fieldMetadataId: COMPANY_INDUSTRY_FLAT_FIELD_METADATA.id,
            relationFieldMetadataId: 'company',
          }),
        ],
        resolvedRelatedRecordPaths: [
          COMPANY_TO_OPPORTUNITY_RESOLVED_RELATED_RECORD_PATH,
        ],
      }),
    ).toBe(false);
  });
});
