import { FieldMetadataType } from 'twenty-shared/types';

import { getRLSDynamicValueLabel } from '@/settings/roles/role-permissions/rule-conditions/utils/getRLSDynamicValueLabel';

const FIELD_METADATA_ITEM_BY_ID = new Map(
  [
    {
      id: 'member-id-field',
      name: 'id',
      label: 'Id',
      type: FieldMetadataType.UUID,
    },
    {
      id: 'member-name-field',
      name: 'name',
      label: 'Name',
      type: FieldMetadataType.FULL_NAME,
    },
    {
      id: 'member-memberships-field',
      name: 'memberships',
      label: 'Memberships',
      type: FieldMetadataType.RELATION,
    },
    {
      id: 'membership-company-field',
      name: 'company',
      label: 'Company',
      type: FieldMetadataType.RELATION,
    },
    {
      id: 'membership-role-field',
      name: 'role',
      label: 'Role',
      type: FieldMetadataType.SELECT,
      options: [
        {
          id: 'lead-option',
          value: 'LEAD',
          label: 'Lead',
          color: 'blue' as const,
          position: 0,
        },
        {
          id: 'member-option',
          value: 'MEMBER',
          label: 'Member',
          color: 'gray' as const,
          position: 1,
        },
      ],
    },
  ].map((field): [string, typeof field] => [field.id, field]),
);

describe('getRLSDynamicValueLabel', () => {
  it('should have no path for the member itself', () => {
    expect(
      getRLSDynamicValueLabel({
        dynamicValue: { workspaceMemberFieldMetadataId: 'member-id-field' },
        fieldMetadataItemByIdMap: FIELD_METADATA_ITEM_BY_ID,
      }),
    ).toBeNull();
  });

  it('should name a member field and its sub-field', () => {
    expect(
      getRLSDynamicValueLabel({
        dynamicValue: {
          workspaceMemberFieldMetadataId: 'member-name-field',
          workspaceMemberSubFieldName: 'firstName',
        },
        fieldMetadataItemByIdMap: FIELD_METADATA_ITEM_BY_ID,
      }),
    ).toBe('Name / First Name');
  });

  it('should name the member relation and the field read on it', () => {
    expect(
      getRLSDynamicValueLabel({
        dynamicValue: {
          workspaceMemberFieldMetadataId: 'membership-company-field',
          workspaceMemberRelationFieldMetadataId: 'member-memberships-field',
        },
        fieldMetadataItemByIdMap: FIELD_METADATA_ITEM_BY_ID,
      }),
    ).toBe('Memberships / Company');
  });

  it('should spell out the relation filter with its option labels', () => {
    expect(
      getRLSDynamicValueLabel({
        dynamicValue: {
          workspaceMemberFieldMetadataId: 'membership-company-field',
          workspaceMemberRelationFieldMetadataId: 'member-memberships-field',
          workspaceMemberRelationFilterFieldMetadataId: 'membership-role-field',
          workspaceMemberRelationFilterValues: ['LEAD', 'MEMBER'],
        },
        fieldMetadataItemByIdMap: FIELD_METADATA_ITEM_BY_ID,
      }),
    ).toBe('Memberships (Role: Lead, Member) / Company');
  });

  it('should not show a field id it cannot resolve', () => {
    expect(
      getRLSDynamicValueLabel({
        dynamicValue: { workspaceMemberFieldMetadataId: 'deleted-field' },
        fieldMetadataItemByIdMap: FIELD_METADATA_ITEM_BY_ID,
      }),
    ).toBe('Unknown field');
  });
});
