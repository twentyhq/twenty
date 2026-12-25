import { type SettingsRolePermissionsSettingPermission } from '@/settings/roles/role-permissions/permission-flags/types/SettingsRolePermissionsSettingPermission';
import { type RoleWithPartialMembers } from '@/settings/roles/types/RoleWithPartialMembers';

export const getGrantedPermissionFlagCount = ({
  role,
  permissions,
}: {
  role: Pick<RoleWithPartialMembers, 'permissionFlags'>;
  permissions: Pick<
    SettingsRolePermissionsSettingPermission,
    'universalIdentifier'
  >[];
}) =>
  permissions.filter((permission) =>
    (role.permissionFlags ?? []).some(
      ({ permissionFlagUniversalIdentifier }) =>
        permissionFlagUniversalIdentifier === permission.universalIdentifier,
    ),
  ).length;
