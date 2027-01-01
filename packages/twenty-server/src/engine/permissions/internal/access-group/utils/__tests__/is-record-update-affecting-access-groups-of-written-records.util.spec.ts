import {
  FieldMetadataType,
  RelationType,
  type RowLevelPermissionPredicate,
  RowLevelPermissionPredicateOperand,
} from 'twenty-shared/types';

import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { addFlatEntityToFlatEntityMapsOrThrow } from 'src/engine/metadata-modules/flat-entity/utils/add-flat-entity-to-flat-entity-maps-or-throw.util';
import { getFlatFieldMetadataMock } from 'src/engine/metadata-modules/flat-field-metadata/__mocks__/get-flat-field-metadata.mock';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { getFlatObjectMetadataMock } from 'src/engine/metadata-modules/flat-object-metadata/__mocks__/get-flat-object-metadata.mock';
import { isRecordUpdateAffectingAccessGroupsOfWrittenRecords } from 'src/engine/permissions/internal/access-group/utils/is-record-update-affecting-access-groups-of-written-records.util';
import { type ResolvedRelatedRecordPath } from 'src/engine/permissions/internal/related-record-path/types/resolved-related-record-path.type';
import { type RoleRecordsPermissions } from 'src/engine/permissions/types/role-records-permissions.type';

const OBJECT_ID = 'opportunity';

const buildField = (
  id: string,
  type: FieldMetadataType,
  overrides: Partial<FlatFieldMetadata> = {},
): FlatFieldMetadata =>
  getFlatFieldMetadataMock({
    id,
    type,
    name: id,
    universalIdentifier: id,
    objectMetadataId: OBJECT_ID,
    ...overrides,
  });

const MANY_TO_ONE = { settings: { relationType: RelationType.MANY_TO_ONE } };
const FIELDS = [
  buildField('stage', FieldMetadataType.SELECT),
  buildField('amount', FieldMetadataType.CURRENCY),
  buildField('company', FieldMetadataType.RELATION, MANY_TO_ONE),
  buildField('targetPerson', FieldMetadataType.MORPH_RELATION, {
    ...MANY_TO_ONE,
    morphId: 'target',
  }),
  buildField('targetCompany', FieldMetadataType.MORPH_RELATION, {
    ...MANY_TO_ONE,
    morphId: 'target',
  }),
];

const buildPredicate = (
  fieldMetadataId: string,
  overrides: Partial<RowLevelPermissionPredicate> = {},
): RowLevelPermissionPredicate => ({
  id: `${fieldMetadataId}-predicate`,
  universalIdentifier: `${fieldMetadataId}-predicate`,
  objectMetadataId: OBJECT_ID,
  fieldMetadataId,
  relationFieldMetadataId: null,
  operand: RowLevelPermissionPredicateOperand.IS,
  value: 'value',
  subFieldName: null,
  rowLevelPermissionPredicateGroupId: null,
  workspaceMemberFieldMetadataId: null,
  workspaceMemberSubFieldName: null,
  roleId: 'role',
  ...overrides,
});

const COMPANY_FLAT_OBJECT_METADATA = getFlatObjectMetadataMock({
  id: 'company',
  universalIdentifier: 'company',
});

const COMPANY_TO_OPPORTUNITY_PATH: ResolvedRelatedRecordPath = {
  isInherent: false,
  sourceFlatObjectMetadata: COMPANY_FLAT_OBJECT_METADATA,
  targetObjectMetadataId: OBJECT_ID,
  hops: [
    {
      flatObjectMetadata: COMPANY_FLAT_OBJECT_METADATA,
      relationFieldMetadataId: 'company-inverse',
      sourceColumnName: 'id',
      targetColumnName: 'companyId',
    },
  ],
};

const buildRoleRecordsPermissions = (
  predicatesByObjectMetadataId: Record<string, RowLevelPermissionPredicate[]>,
): RoleRecordsPermissions => ({
  canReadAllRecords: false,
  canUpdateAllRecords: false,
  canSoftDeleteAllRecords: false,
  canDestroyAllRecords: false,
  objects: Object.fromEntries(
    Object.entries(predicatesByObjectMetadataId).map(
      ([objectMetadataId, predicates]) => [
        objectMetadataId,
        {
          canCreateAllRecords: false,
          canReadAllRecords: false,
          canUpdateAllRecords: false,
          canSoftDeleteAllRecords: false,
          canDestroyAllRecords: false,
          unreadableFields: [],
          uneditableFields: [],
          rowLevelRecordsPermissions: [
            {
              ruleId: `${objectMetadataId}-rule`,
              canCreateRecords: false,
              canReadRecords: true,
              canUpdateRecords: false,
              canSoftDeleteRecords: false,
              canDestroyRecords: false,
              predicates,
              predicateGroups: [],
              unreadableFields: [],
              uneditableFields: [],
            },
          ],
        },
      ],
    ),
  ),
});

const isUpdateAffectingAccessGroups = ({
  predicates = [],
  relatedRecordPaths = [],
  updatedColumnNames,
}: {
  predicates?: RowLevelPermissionPredicate[];
  relatedRecordPaths?: ResolvedRelatedRecordPath[];
  updatedColumnNames: string[];
}) =>
  isRecordUpdateAffectingAccessGroupsOfWrittenRecords({
    updatedColumnNames,
    objectMetadataId: OBJECT_ID,
    metadataMaps: {
      flatObjectMetadataMaps: addFlatEntityToFlatEntityMapsOrThrow({
        flatEntity: getFlatObjectMetadataMock({
          id: OBJECT_ID,
          universalIdentifier: OBJECT_ID,
          fieldIds: FIELDS.map(({ id }) => id),
        }),
        flatEntityMaps: createEmptyFlatEntityMaps(),
      }),
      flatFieldMetadataMaps: FIELDS.reduce(
        (flatEntityMaps, flatEntity) =>
          addFlatEntityToFlatEntityMapsOrThrow({ flatEntity, flatEntityMaps }),
        createEmptyFlatEntityMaps(),
      ),
      resolvedRelatedRecordPaths: relatedRecordPaths,
      rolesPermissions: {
        role: buildRoleRecordsPermissions({
          [OBJECT_ID]: predicates,
          company: [],
        }),
      },
    },
  });

describe('isRecordUpdateAffectingAccessGroupsOfWrittenRecords', () => {
  it.each([
    ['a field a predicate reads', [buildPredicate('stage')], ['stage'], true],
    [
      'a subfield column of a field a predicate reads',
      [buildPredicate('amount')],
      ['amountAmountMicros'],
      true,
    ],
    [
      'the join column of a predicate evaluated through a relation',
      [buildPredicate('industry', { relationFieldMetadataId: 'company' })],
      ['companyId'],
      true,
    ],
    [
      'a sibling column of a morph relation a predicate reads',
      [buildPredicate('targetPerson')],
      ['targetCompanyId'],
      true,
    ],
    ['deletedAt', [], ['deletedAt'], true],
    [
      'any column when a predicate depends on the clock',
      [
        buildPredicate('stage', {
          operand: RowLevelPermissionPredicateOperand.IS_IN_PAST,
        }),
      ],
      ['name'],
      true,
    ],
    ['no column a predicate reads', [buildPredicate('stage')], ['name'], false],
  ])(
    'should be affected by %s: %s',
    (_case, predicates, updatedColumnNames, expected) => {
      expect(
        isUpdateAffectingAccessGroups({ predicates, updatedColumnNames }),
      ).toBe(expected);
    },
  );

  it('should be affected by the join column of a related record path feeding its access', () => {
    expect(
      isUpdateAffectingAccessGroups({
        relatedRecordPaths: [COMPANY_TO_OPPORTUNITY_PATH],
        updatedColumnNames: ['companyId'],
      }),
    ).toBe(true);
  });
});
