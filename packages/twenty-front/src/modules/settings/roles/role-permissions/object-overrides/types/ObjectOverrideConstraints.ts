import { type SettingsRoleObjectPermissionKey } from '@/settings/roles/role-permissions/object-overrides/constants/SettingsRoleObjectPermissionIconConfig';

export type ObjectOverrideConstraints = {
  requiredOperations: SettingsRoleObjectPermissionKey[];
  requiredReason: string;
  isRequestedObject: boolean;
};
