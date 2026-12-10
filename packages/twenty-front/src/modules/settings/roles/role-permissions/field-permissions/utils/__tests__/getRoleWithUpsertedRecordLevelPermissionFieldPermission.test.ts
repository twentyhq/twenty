import { DEFAULT_SETTINGS_DRAFT_ROLE } from '@/settings/roles/constants/DefaultSettingsDraftRole';
import { getRoleWithUpsertedRecordLevelPermissionFieldPermission } from '@/settings/roles/role-permissions/field-permissions/utils/getRoleWithUpsertedRecordLevelPermissionFieldPermission';
import { type RoleWithPartialMembers } from '@/settings/roles/types/RoleWithPartialMembers';
import { type FieldPermission } from '~/generated-metadata/graphql';

const buildFieldPermission = (
  overrides: Partial<FieldPermission>,
): FieldPermission => ({
  id: 'field-permission-1',
  fieldMetadataId: 'field-1',
  objectMetadataId: 'object-1',
  roleId: 'role-1',
  rowLevelPermissionPredicateGroupId: 'predicate-group-1',
  canReadFieldValue: false,
  ...overrides,
});

const ROLE: RoleWithPartialMembers = {
  ...DEFAULT_SETTINGS_DRAFT_ROLE,
  id: 'role-1',
};

describe('getRoleWithUpsertedRecordLevelPermissionFieldPermission', () => {
  it('adds the field permission to the record-level list only', () => {
    const fieldPermission = buildFieldPermission({});

    const updatedRole = getRoleWithUpsertedRecordLevelPermissionFieldPermission(
      { role: ROLE, fieldPermissionToUpsert: fieldPermission },
    );

    expect(updatedRole.fieldPermissions).toEqual([]);
    expect(updatedRole.rowLevelPermissionFieldPermissions).toEqual([
      fieldPermission,
    ]);
  });

  it('keeps the same field apart across two record-level permissions', () => {
    const firstFieldPermission = buildFieldPermission({});
    const secondFieldPermission = buildFieldPermission({
      id: 'field-permission-2',
      rowLevelPermissionPredicateGroupId: 'predicate-group-2',
    });

    const role = getRoleWithUpsertedRecordLevelPermissionFieldPermission({
      role: ROLE,
      fieldPermissionToUpsert: firstFieldPermission,
    });

    const updatedRole = getRoleWithUpsertedRecordLevelPermissionFieldPermission(
      {
        role,
        fieldPermissionToUpsert: { ...secondFieldPermission },
      },
    );

    expect(updatedRole.rowLevelPermissionFieldPermissions).toEqual([
      firstFieldPermission,
      secondFieldPermission,
    ]);
  });

  it('replaces the entry of the same field and record-level permission', () => {
    const role = getRoleWithUpsertedRecordLevelPermissionFieldPermission({
      role: ROLE,
      fieldPermissionToUpsert: buildFieldPermission({}),
    });

    const updatedFieldPermission = buildFieldPermission({
      canReadFieldValue: null,
    });

    const updatedRole = getRoleWithUpsertedRecordLevelPermissionFieldPermission(
      { role, fieldPermissionToUpsert: updatedFieldPermission },
    );

    expect(updatedRole.rowLevelPermissionFieldPermissions).toEqual([
      updatedFieldPermission,
    ]);
  });
});
