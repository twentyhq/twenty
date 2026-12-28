import { type ApplicationAccess } from 'twenty-shared/application';

import { type PermissionApplication } from '@/applications/types/PermissionApplication';
import { type SettingsRolePermissionsSettingPermission } from '@/settings/roles/role-permissions/permission-flags/types/SettingsRolePermissionsSettingPermission';

export type AiPermissionsApplication = PermissionApplication & {
  access: ApplicationAccess;
  permissions: SettingsRolePermissionsSettingPermission[];
  grantedPermissionCount: number;
  logicFunctions: { id: string; label: string }[];
  mcpServers: {
    id: string;
    label: string;
    tools: { name: string; label: string }[];
  }[];
};
