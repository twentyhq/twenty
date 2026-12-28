import { type SettingsRoleObjectPermissionKey } from '@/settings/roles/role-permissions/object-overrides/constants/SettingsRoleObjectPermissionIconConfig';

// Objects declare the actions they disable under the names of object permissions
export const OBJECT_PERMISSION_ACTION_BY_OPERATION = {
  canReadAllRecords: 'canReadObjectRecords',
  canUpdateAllRecords: 'canUpdateObjectRecords',
  canSoftDeleteAllRecords: 'canSoftDeleteObjectRecords',
  canDestroyAllRecords: 'canDestroyObjectRecords',
} as const satisfies Record<SettingsRoleObjectPermissionKey, string>;
