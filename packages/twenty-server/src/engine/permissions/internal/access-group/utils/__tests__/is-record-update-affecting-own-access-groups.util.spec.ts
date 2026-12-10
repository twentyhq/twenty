import {
  FieldMetadataType,
  RelationType,
  type RowLevelPermissionPredicate,
  type RowLevelPermissionPredicateGroup,
  RowLevelPermissionPredicateGroupLogicalOperator,
  RowLevelPermissionPredicateOperand,
} from 'twenty-shared/types';

import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { addFlatEntityToFlatEntityMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/add-flat-entity-to-flat-entity-maps-or-throw.util';
import { getFlatFieldMetadataMock } from 'src/engine/metadata-modules/flat-field-metadata/__mocks__/get-flat-field-metadata.mock';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { getFlatObjectMetadataMock } from 'src/engine/metadata-modules/flat-object-metadata/__mocks__/get-flat-object-metadata.mock';
import { isRecordUpdateAffectingOwnAccessGroups } from 'src/engine/permissions/internal/access-group/utils/is-record-update-affecting-own-access-groups.util';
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
const OPPORTUNITY_ID = 'opportunity';
const COMPANY_ID = 'company';
const TARGET_MORPH_ID = 'target-morph-id';

const buildField = (
  overrides: Pick<FlatFieldMetadata, 'id' | 'type'> &
    Partial<FlatFieldMetadata>,
): FlatFieldMetadata =>
  getFlatFieldMetadataMock({
    universalIdentifier: overrides.id,
    objectMetadataId: OPPORTUNITY_ID,
    name: overrides.id,
    ...overrides,
  });

const buildManyToOneField = ({
  id,
  type = FieldMetadataType.RELATION,
  morphId = null,
}: {
  id: string;
  type?: FieldMetadataType.RELATION | FieldMetadataType.MORPH_RELATION;
  morphId?: string | null;
}): FlatFieldMetadata =>
  buildField({
    id,
    type,
    morphId,
    relationTargetObjectMetadataId: COMPANY_ID,
    relationTargetFieldMetadataId: `${id}-inverse`,
    settings: {
      relationType: RelationType.MANY_TO_ONE,
      joinColumnName: `${id}Id`,
    },
  });

const OPPORTUNITY_FIELDS = [
  buildField({ id: 'name', type: FieldMetadataType.TEXT }),
  buildField({ id: 'stage', type: FieldMetadataType.SELECT }),
  buildField({ id: 'amount', type: FieldMetadataType.CURRENCY }),
  buildField({ id: 'score', type: FieldMetadataType.NUMBER }),
  buildField({ id: 'closeDate', type: FieldMetadataType.DATE_TIME }),
  buildField({ id: 'searchVector', type: FieldMetadataType.TS_VECTOR }),
  buildManyToOneField({ id: 'owner' }),
  buildManyToOneField({ id: 'company' }),
  buildManyToOneField({
    id: 'targetPerson',
    type: FieldMetadataType.MORPH_RELATION,
    morphId: TARGET_MORPH_ID,
  }),
  buildManyToOneField({
    id: 'targetCompany',
    type: FieldMetadataType.MORPH_RELATION,
    morphId: TARGET_MORPH_ID,
  }),
];
const COMPANY_INDUSTRY = buildField({
  id: 'industry',
  type: FieldMetadataType.TEXT,
  objectMetadataId: COMPANY_ID,
});

const OPPORTUNITY = getFlatObjectMetadataMock({
  id: OPPORTUNITY_ID,
  universalIdentifier: OPPORTUNITY_ID,
  fieldIds: OPPORTUNITY_FIELDS.map(({ id }) => id),
});
const COMPANY = getFlatObjectMetadataMock({
  id: COMPANY_ID,
  universalIdentifier: COMPANY_ID,
  fieldIds: [COMPANY_INDUSTRY.id],
});

const flatObjectMetadataMaps = [OPPORTUNITY, COMPANY].reduce(
  (flatEntityMaps, flatEntity) =>
    addFlatEntityToFlatEntityMapsOrThrow({ flatEntity, flatEntityMaps }),
  createEmptyFlatEntityMaps(),
);
const flatFieldMetadataMaps = [...OPPORTUNITY_FIELDS, COMPANY_INDUSTRY].reduce(
  (flatEntityMaps, flatEntity) =>
    addFlatEntityToFlatEntityMapsOrThrow({ flatEntity, flatEntityMaps }),
  createEmptyFlatEntityMaps(),
);

const buildPredicate = (
  overrides: Pick<RowLevelPermissionPredicate, 'fieldMetadataId'> &
    Partial<RowLevelPermissionPredicate>,
): RowLevelPermissionPredicate => ({
  id: `${overrides.fieldMetadataId}-predicate`,
  objectMetadataId: OPPORTUNITY_ID,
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

const NESTED_OR_GROUP: RowLevelPermissionPredicateGroup = {
  id: 'nested-group-id',
  parentRowLevelPermissionPredicateGroupId: null,
  logicalOperator: RowLevelPermissionPredicateGroupLogicalOperator.OR,
  objectMetadataId: OPPORTUNITY_ID,
  positionInRowLevelPermissionPredicateGroup: null,
  canReadRecords: true,
  canUpdateRecords: false,
  canSoftDeleteRecords: false,
  canDestroyRecords: false,
  roleId: ROLE_ID,
};

const RULE_PREDICATES = [
  buildPredicate({
    fieldMetadataId: 'stage',
    rowLevelPermissionPredicateGroupId: NESTED_OR_GROUP.id,
  }),
  buildPredicate({ fieldMetadataId: 'amount', subFieldName: 'currencyCode' }),
  buildPredicate({
    fieldMetadataId: 'owner',
    value: null,
    workspaceMemberFieldMetadataId: 'workspace-member-id-field-id',
  }),
];

const COMPANY_TO_OPPORTUNITY: ResolvedRelatedRecordPath = {
  isInherent: false,
  sourceFlatObjectMetadata: COMPANY,
  targetObjectMetadataId: OPPORTUNITY_ID,
  hops: [
    {
      flatObjectMetadata: COMPANY,
      relationFieldMetadataId: 'company-inverse',
      sourceColumnName: 'id',
      targetColumnName: 'companyId',
    },
  ],
};

const buildRule = (
  predicates: RowLevelPermissionPredicate[],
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
      predicates,
      predicateGroups: [NESTED_OR_GROUP],
      unreadableFields: [],
      uneditableFields: [],
    },
  ],
});

const isAffecting = ({
  updatedColumnNames,
  predicates,
  resolvedRelatedRecordPaths = [],
}: {
  updatedColumnNames: string[];
  predicates?: RowLevelPermissionPredicate[];
  resolvedRelatedRecordPaths?: ResolvedRelatedRecordPath[];
}) =>
  isRecordUpdateAffectingOwnAccessGroups({
    updatedColumnNames,
    objectMetadataId: OPPORTUNITY_ID,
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
            [COMPANY_ID]: buildRule([]),
            ...(predicates ? { [OPPORTUNITY_ID]: buildRule(predicates) } : {}),
          },
        },
      },
    },
  });

describe('isRecordUpdateAffectingOwnAccessGroups', () => {
  it('should be affected by a column a rule predicate reads', () => {
    expect(
      isAffecting({
        updatedColumnNames: ['stage'],
        predicates: RULE_PREDICATES,
      }),
    ).toBe(true);
    expect(
      isAffecting({
        updatedColumnNames: ['amountCurrencyCode'],
        predicates: RULE_PREDICATES,
      }),
    ).toBe(true);
    expect(
      isAffecting({
        updatedColumnNames: ['name', 'ownerId'],
        predicates: RULE_PREDICATES,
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

    expect(isAffecting({ updatedColumnNames: ['name'] })).toBe(true);
  });

  it('should be affected by the join column of a predicate evaluated through a relation', () => {
    expect(
      isAffecting({
        updatedColumnNames: ['companyId'],
        predicates: [
          buildPredicate({
            fieldMetadataId: COMPANY_INDUSTRY.id,
            relationFieldMetadataId: 'company',
          }),
        ],
      }),
    ).toBe(true);
  });

  it('should be affected by the join column of a related record path feeding its access', () => {
    expect(
      isAffecting({
        updatedColumnNames: ['companyId'],
        resolvedRelatedRecordPaths: [COMPANY_TO_OPPORTUNITY],
      }),
    ).toBe(true);
  });

  it('should be affected by deletedAt and by a formula column a rule reads', () => {
    expect(isAffecting({ updatedColumnNames: ['deletedAt'] })).toBe(true);
    expect(
      isAffecting({
        updatedColumnNames: ['name', 'score'],
        predicates: [buildPredicate({ fieldMetadataId: 'score' })],
      }),
    ).toBe(true);
  });

  it('should be affected by every join column of a morph relation a rule reads', () => {
    expect(
      isAffecting({
        updatedColumnNames: ['targetCompanyId'],
        predicates: [buildPredicate({ fieldMetadataId: 'targetPerson' })],
      }),
    ).toBe(true);
  });

  it('should be affected by any column when a rule reads the current time or a generated column', () => {
    expect(
      isAffecting({
        updatedColumnNames: ['name'],
        predicates: [
          buildPredicate({
            fieldMetadataId: 'closeDate',
            operand: RowLevelPermissionPredicateOperand.IS_IN_PAST,
          }),
        ],
      }),
    ).toBe(true);
    expect(
      isAffecting({
        updatedColumnNames: ['name'],
        predicates: [
          buildPredicate({
            fieldMetadataId: 'searchVector',
            operand: RowLevelPermissionPredicateOperand.VECTOR_SEARCH,
          }),
        ],
      }),
    ).toBe(true);
  });

  it('should not be affected by a column nothing reads', () => {
    expect(
      isAffecting({
        updatedColumnNames: ['name'],
        predicates: [
          ...RULE_PREDICATES,
          buildPredicate({
            fieldMetadataId: COMPANY_INDUSTRY.id,
            relationFieldMetadataId: 'company',
          }),
        ],
        resolvedRelatedRecordPaths: [COMPANY_TO_OPPORTUNITY],
      }),
    ).toBe(false);
  });
});
