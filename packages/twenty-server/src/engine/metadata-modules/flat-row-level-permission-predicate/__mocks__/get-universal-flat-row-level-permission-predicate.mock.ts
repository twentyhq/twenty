/* @license Enterprise */

import { faker } from '@faker-js/faker';
import { RowLevelPermissionPredicateOperand } from 'twenty-shared/types';

import { type UniversalFlatRowLevelPermissionPredicate } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-row-level-permission-predicate.type';

type UniversalFlatRowLevelPermissionPredicateOverrides = Pick<
  UniversalFlatRowLevelPermissionPredicate,
  | 'universalIdentifier'
  | 'objectMetadataUniversalIdentifier'
  | 'roleUniversalIdentifier'
  | 'fieldMetadataUniversalIdentifier'
> &
  Partial<UniversalFlatRowLevelPermissionPredicate>;

export const getUniversalFlatRowLevelPermissionPredicateMock = (
  overrides: UniversalFlatRowLevelPermissionPredicateOverrides,
): UniversalFlatRowLevelPermissionPredicate => {
  const createdAt = '2024-01-01T00:00:00.000Z';

  return {
    applicationUniversalIdentifier: faker.string.uuid(),
    relationFieldMetadataUniversalIdentifier: null,
    workspaceMemberFieldMetadataUniversalIdentifier: null,
    workspaceMemberRelationFieldMetadataUniversalIdentifier: null,
    workspaceMemberRelationFilterFieldMetadataUniversalIdentifier: null,
    workspaceMemberRelationFilterValues: null,
    rowLevelPermissionPredicateGroupUniversalIdentifier: null,
    rowLevelPermissionRuleUniversalIdentifier: null,
    operand: RowLevelPermissionPredicateOperand.IS,
    value: null,
    subFieldName: null,
    workspaceMemberSubFieldName: null,
    positionInRowLevelPermissionPredicateGroup: null,
    createdAt,
    updatedAt: createdAt,
    deletedAt: null,
    ...overrides,
  };
};
