import { type SettingsRolePermissionsSettingPermission } from '@/settings/roles/role-permissions/permission-flags/types/SettingsRolePermissionsSettingPermission';
import { isDefined } from 'twenty-shared/utils';

export const getApplicationPermissionFlags = ({
  permissionFlags,
  applicationId,
  permissionType,
}: {
  permissionFlags: SettingsRolePermissionsSettingPermission[];
  applicationId: string | undefined;
  permissionType?: string;
}): SettingsRolePermissionsSettingPermission[] =>
  permissionFlags.filter(
    (permissionFlag) =>
      permissionFlag.applicationId === applicationId &&
      (!isDefined(permissionType) ||
        permissionFlag.permissionType === permissionType),
  );
