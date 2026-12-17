import { type SettingsRoleObjectPermissionKey } from '@/settings/roles/role-permissions/object-overrides/constants/SettingsRoleObjectPermissionIconConfig';

export const getAllObjectsPermissions = (
  operations: SettingsRoleObjectPermissionKey[],
) => ({
  canReadAllObjectRecords: operations.includes('canReadObjectRecords'),
  canUpdateAllObjectRecords: operations.includes('canUpdateObjectRecords'),
  canSoftDeleteAllObjectRecords: operations.includes(
    'canSoftDeleteObjectRecords',
  ),
  canDestroyAllObjectRecords: operations.includes('canDestroyObjectRecords'),
});
