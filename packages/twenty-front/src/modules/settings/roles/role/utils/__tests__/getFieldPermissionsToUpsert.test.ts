import { getFieldPermissionsToUpsert } from '@/settings/roles/role/utils/getFieldPermissionsToUpsert';
import { type FieldPermission } from '~/generated-metadata/graphql';

const buildFieldPermission = (
  overrides: Partial<FieldPermission>,
): FieldPermission => ({
  __typename: 'FieldPermission',
  id: 'field-permission-id',
  roleId: 'role-id',
  objectMetadataId: 'object-id',
  fieldMetadataId: 'field-id',
  canReadFieldValue: false,
  canUpdateFieldValue: null,
  rowLevelPermissionPredicateGroupId: null,
  ...overrides,
});

describe('getFieldPermissionsToUpsert', () => {
  it('compares a field only with the entry of the same record-level permission', () => {
    const persistedFieldPermissions = [
      buildFieldPermission({ rowLevelPermissionPredicateGroupId: 'group-1' }),
      buildFieldPermission({
        rowLevelPermissionPredicateGroupId: 'group-2',
        canReadFieldValue: null,
      }),
    ];

    const fieldPermissionsToUpsert = getFieldPermissionsToUpsert({
      dirtyFieldPermissions: [
        buildFieldPermission({ rowLevelPermissionPredicateGroupId: 'group-1' }),
        buildFieldPermission({ rowLevelPermissionPredicateGroupId: 'group-2' }),
      ],
      persistedFieldPermissions,
    });

    expect(
      fieldPermissionsToUpsert.map(
        ({ rowLevelPermissionPredicateGroupId }) =>
          rowLevelPermissionPredicateGroupId,
      ),
    ).toEqual(['group-2']);
  });

  it('upserts a new entry only when it restricts the field', () => {
    const fieldPermissionsToUpsert = getFieldPermissionsToUpsert({
      dirtyFieldPermissions: [
        buildFieldPermission({ rowLevelPermissionPredicateGroupId: 'group-1' }),
        buildFieldPermission({
          rowLevelPermissionPredicateGroupId: 'group-2',
          canReadFieldValue: null,
        }),
      ],
      persistedFieldPermissions: [],
    });

    expect(
      fieldPermissionsToUpsert.map(
        ({ rowLevelPermissionPredicateGroupId }) =>
          rowLevelPermissionPredicateGroupId,
      ),
    ).toEqual(['group-1']);
  });
});
