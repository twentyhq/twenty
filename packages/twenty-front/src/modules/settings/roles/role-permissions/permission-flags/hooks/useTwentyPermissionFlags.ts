import { useSettingsPermissionFlags } from '@/settings/roles/role-permissions/permission-flags/hooks/useSettingsPermissionFlags';
import { useTwentyStandardApplicationId } from '@/settings/roles/role-permissions/permission-flags/hooks/useTwentyStandardApplicationId';
import { type SettingsRolePermissionsSettingPermission } from '@/settings/roles/role-permissions/permission-flags/types/SettingsRolePermissionsSettingPermission';
import { getApplicationPermissionFlags } from '@/settings/roles/role-permissions/permission-flags/utils/getApplicationPermissionFlags';
import { isItemPermissionFlag } from '@/settings/roles/role-permissions/permission-flags/utils/isItemPermissionFlag';

export const useTwentyPermissionFlags = (): {
  toolPermissions: SettingsRolePermissionsSettingPermission[];
  settingsPermissions: SettingsRolePermissionsSettingPermission[];
} => {
  const permissionFlags = useSettingsPermissionFlags();
  const twentyStandardApplicationId = useTwentyStandardApplicationId();

  const twentyPermissionFlags = getApplicationPermissionFlags({
    permissionFlags,
    applicationId: twentyStandardApplicationId,
  });
  // Actions on workflows, agents and views are chosen on the role page, like settings pages
  const isToolPermission = (
    permissionFlag: SettingsRolePermissionsSettingPermission,
  ) =>
    permissionFlag.permissionType === 'tool' &&
    !isItemPermissionFlag(permissionFlag);

  return {
    toolPermissions: twentyPermissionFlags.filter(isToolPermission),
    settingsPermissions: twentyPermissionFlags.filter(
      (permissionFlag) => !isToolPermission(permissionFlag),
    ),
  };
};
