import { type SettingsRoleObjectPermissionKey } from '@/settings/roles/role-permissions/object-overrides/constants/SettingsRoleObjectPermissionIconConfig';

export type ApplicationAccessOperations = {
  granted: SettingsRoleObjectPermissionKey[];
  required: SettingsRoleObjectPermissionKey[];
};
