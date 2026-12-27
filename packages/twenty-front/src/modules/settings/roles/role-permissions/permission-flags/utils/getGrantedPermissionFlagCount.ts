import { type SettingsRolePermissionsSettingPermission } from '@/settings/roles/role-permissions/permission-flags/types/SettingsRolePermissionsSettingPermission';
import { type RoleManifest } from 'twenty-shared/application';

export const getGrantedPermissionFlagCount = ({
  role,
  permissions,
}: {
  role: Pick<RoleManifest, 'permissionFlagUniversalIdentifiers'>;
  permissions: Pick<
    SettingsRolePermissionsSettingPermission,
    'universalIdentifier'
  >[];
}) =>
  permissions.filter((permission) =>
    role.permissionFlagUniversalIdentifiers?.includes(
      permission.universalIdentifier,
    ),
  ).length;
