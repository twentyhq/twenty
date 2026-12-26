import { isDefined } from 'twenty-shared/utils';

import {
  convertPredicateToRecordFilter,
  convertRecordFilterToPredicate,
} from '@/settings/roles/role-permissions/rule-conditions/utils/rowLevelPermissionPredicateConversion';
import {
  type RowLevelPermissionPredicate,
  RowLevelPermissionPredicateOperand,
} from '~/generated-metadata/graphql';
import { getMockFieldMetadataItemOrThrow } from '~/testing/utils/getMockFieldMetadataItemOrThrow';
import { getMockObjectMetadataItemOrThrow } from '~/testing/utils/getMockObjectMetadataItemOrThrow';

const COMPANY_ID_FIELD = getMockFieldMetadataItemOrThrow({
  objectMetadataItem: getMockObjectMetadataItemOrThrow('company'),
  fieldName: 'id',
});

const MEMBERSHIP_PREDICATE: RowLevelPermissionPredicate = {
  __typename: 'RowLevelPermissionPredicate',
  id: 'predicate-id',
  universalIdentifier: 'predicate-id',
  fieldMetadataId: COMPANY_ID_FIELD.id,
  objectMetadataId: 'company-object',
  roleId: 'role-id',
  operand: RowLevelPermissionPredicateOperand.IS,
  value: null,
  workspaceMemberFieldMetadataId: 'membership-company-field',
  workspaceMemberSubFieldName: null,
  workspaceMemberRelationFieldMetadataId: 'member-memberships-field',
  workspaceMemberRelationFilterFieldMetadataId: 'membership-role-field',
  workspaceMemberRelationFilterValues: ['LEAD'],
};

describe('rowLevelPermissionPredicateConversion', () => {
  it('should keep the member relation of a dynamic value through an edit', () => {
    const recordFilter = convertPredicateToRecordFilter(
      MEMBERSHIP_PREDICATE,
      COMPANY_ID_FIELD,
    );

    const predicate = isDefined(recordFilter)
      ? convertRecordFilterToPredicate({
          filter: recordFilter,
          roleId: 'role-id',
          objectMetadataId: 'company-object',
        })
      : null;

    expect(predicate).toEqual(
      expect.objectContaining({
        workspaceMemberFieldMetadataId: 'membership-company-field',
        workspaceMemberRelationFieldMetadataId: 'member-memberships-field',
        workspaceMemberRelationFilterFieldMetadataId: 'membership-role-field',
        workspaceMemberRelationFilterValues: ['LEAD'],
      }),
    );
  });
});
