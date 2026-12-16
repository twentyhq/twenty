import { DEFAULT_SETTINGS_DRAFT_ROLE } from '@/settings/roles/constants/DefaultSettingsDraftRole';
import { getRoleWithDefaultAdvancedObjectPermissions } from '@/settings/roles/role-permissions/object-overrides/utils/getRoleWithDefaultAdvancedObjectPermissions';
import { getNewRoleWithUpdate } from '@/settings/roles/role/utils/getNewRoleWithUpdate';
import { type RoleWithPartialMembers } from '@/settings/roles/types/RoleWithPartialMembers';
import { getMockObjectMetadataItemOrThrow } from '~/testing/utils/getMockObjectMetadataItemOrThrow';

const attachment = getMockObjectMetadataItemOrThrow('attachment');

const advancedObjectMetadataItems = [
  {
    ...attachment,
    fields: [{ ...attachment.fields[0], name: 'targetMessage' }],
  },
  getMockObjectMetadataItemOrThrow('message'),
];

const NO_DELETE = {
  canSoftDeleteAllObjectRecords: false,
  canDestroyAllObjectRecords: false,
};

const newRole = getRoleWithDefaultAdvancedObjectPermissions({
  role: {
    ...DEFAULT_SETTINGS_DRAFT_ROLE,
    id: 'role-id',
    canReadAllObjectRecords: true,
    canUpdateAllObjectRecords: true,
    canSoftDeleteAllObjectRecords: true,
    canDestroyAllObjectRecords: true,
  },
  advancedObjectMetadataItems,
  canUseRowLevelPermissions: true,
});

const updateRole = (role: RoleWithPartialMembers) =>
  getNewRoleWithUpdate({
    role,
    update: NO_DELETE,
    advancedObjectMetadataItems,
    canUseRowLevelPermissions: true,
  });

describe('getNewRoleWithUpdate', () => {
  it('should give the default rules the new record permissions', () => {
    const updatedRole = updateRole(newRole);

    expect(updatedRole).toMatchObject(NO_DELETE);
    expect(updatedRole.rowLevelPermissionRules).toEqual([
      expect.objectContaining({
        canReadRecords: true,
        canUpdateRecords: true,
        canSoftDeleteRecords: false,
        canDestroyRecords: false,
      }),
    ]);
  });

  it('should keep the rules the person changed', () => {
    const rowLevelPermissionRules = newRole.rowLevelPermissionRules?.map(
      (rule) => ({ ...rule, canUpdateRecords: false }),
    );

    expect(
      updateRole({ ...newRole, rowLevelPermissionRules })
        .rowLevelPermissionRules,
    ).toEqual(rowLevelPermissionRules);
  });
});
