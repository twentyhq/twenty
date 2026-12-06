import { type FlattenedRowLevelPermissionPredicateManifest } from 'twenty-shared/application';
import { RowLevelPermissionPredicateOperand } from 'twenty-shared/types';

import { fromRowLevelPermissionPredicateManifestToUniversalFlatRowLevelPermissionPredicate } from 'src/engine/core-modules/application/application-manifest/converters/from-row-level-permission-predicate-manifest-to-universal-flat-row-level-permission-predicate.util';

const PREDICATE_MANIFEST = {
  universalIdentifier: 'predicate',
  objectUniversalIdentifier: 'company',
  fieldUniversalIdentifier: 'company-id',
  operand: RowLevelPermissionPredicateOperand.IS,
} satisfies Omit<
  FlattenedRowLevelPermissionPredicateManifest,
  'rowLevelPermissionRuleUniversalIdentifier'
>;

const convert = (
  rowLevelPermissionPredicateManifest: Omit<
    FlattenedRowLevelPermissionPredicateManifest,
    'rowLevelPermissionRuleUniversalIdentifier'
  >,
) =>
  fromRowLevelPermissionPredicateManifestToUniversalFlatRowLevelPermissionPredicate(
    {
      rowLevelPermissionPredicateManifest,
      roleUniversalIdentifier: 'role',
      applicationUniversalIdentifier: 'application',
      now: '2026-12-04T00:00:00.000Z',
    },
  );

describe('fromRowLevelPermissionPredicateManifestToUniversalFlatRowLevelPermissionPredicate', () => {
  it('should leave every optional reference null when the manifest declares none', () => {
    expect(convert(PREDICATE_MANIFEST)).toEqual({
      universalIdentifier: 'predicate',
      applicationUniversalIdentifier: 'application',
      roleUniversalIdentifier: 'role',
      objectMetadataUniversalIdentifier: 'company',
      fieldMetadataUniversalIdentifier: 'company-id',
      relationFieldMetadataUniversalIdentifier: null,
      operand: RowLevelPermissionPredicateOperand.IS,
      value: null,
      subFieldName: null,
      workspaceMemberFieldMetadataUniversalIdentifier: null,
      workspaceMemberSubFieldName: null,
      workspaceMemberRelationFieldMetadataUniversalIdentifier: null,
      workspaceMemberRelationFilterFieldMetadataUniversalIdentifier: null,
      workspaceMemberRelationFilterValues: null,
      rowLevelPermissionPredicateGroupUniversalIdentifier: null,
      rowLevelPermissionRuleUniversalIdentifier: null,
      positionInRowLevelPermissionPredicateGroup: null,
      createdAt: '2026-12-04T00:00:00.000Z',
      updatedAt: '2026-12-04T00:00:00.000Z',
      deletedAt: null,
    });
  });

  it('should map the relation of the workspace member the member values are read through', () => {
    expect(
      convert({
        ...PREDICATE_MANIFEST,
        workspaceMemberFieldUniversalIdentifier: 'seat-company',
        workspaceMemberRelationFieldUniversalIdentifier: 'member-seats',
      }),
    ).toMatchObject({
      workspaceMemberFieldMetadataUniversalIdentifier: 'seat-company',
      workspaceMemberRelationFieldMetadataUniversalIdentifier: 'member-seats',
      workspaceMemberRelationFilterFieldMetadataUniversalIdentifier: null,
      workspaceMemberRelationFilterValues: null,
    });
  });

  it('should map the filter on the records of the workspace member relation', () => {
    expect(
      convert({
        ...PREDICATE_MANIFEST,
        workspaceMemberFieldUniversalIdentifier: 'seat-company',
        workspaceMemberRelationFieldUniversalIdentifier: 'member-seats',
        workspaceMemberRelationFilterFieldUniversalIdentifier: 'seat-role',
        workspaceMemberRelationFilterValues: ['LEAD', 'DEPUTY'],
      }),
    ).toMatchObject({
      workspaceMemberRelationFieldMetadataUniversalIdentifier: 'member-seats',
      workspaceMemberRelationFilterFieldMetadataUniversalIdentifier:
        'seat-role',
      workspaceMemberRelationFilterValues: ['LEAD', 'DEPUTY'],
    });
  });

  it('should map the relation of the record the compared field is read through', () => {
    expect(
      convert({
        ...PREDICATE_MANIFEST,
        relationFieldUniversalIdentifier: 'company-seats',
      }),
    ).toMatchObject({
      relationFieldMetadataUniversalIdentifier: 'company-seats',
    });
  });
});
