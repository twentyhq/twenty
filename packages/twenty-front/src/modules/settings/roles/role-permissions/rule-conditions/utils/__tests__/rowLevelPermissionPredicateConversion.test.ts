import { FieldMetadataType } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import {
  convertPredicateToRecordFilter,
  convertRecordFilterToPredicate,
} from '@/settings/roles/role-permissions/rule-conditions/utils/rowLevelPermissionPredicateConversion';
import {
  type RowLevelPermissionPredicate,
  RowLevelPermissionPredicateOperand,
} from '~/generated-metadata/graphql';

const COMPANY_FIELD = {
  id: 'company-id-field',
  label: 'Id',
  type: FieldMetadataType.UUID,
} as FieldMetadataItem;

const MEMBERSHIP_PREDICATE: RowLevelPermissionPredicate = {
  __typename: 'RowLevelPermissionPredicate',
  id: 'predicate-id',
  fieldMetadataId: 'company-id-field',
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
      COMPANY_FIELD,
    );

    const predicate = isDefined(recordFilter)
      ? convertRecordFilterToPredicate(
          recordFilter,
          'role-id',
          'company-object',
        )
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
