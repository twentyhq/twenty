import { useSettingsPermissionFlags } from '@/settings/roles/role-permissions/permission-flags/hooks/useSettingsPermissionFlags';
import { useTwentyStandardApplicationId } from '@/settings/roles/role-permissions/permission-flags/hooks/useTwentyStandardApplicationId';
import { type SettingsRolePermissionsSettingPermission } from '@/settings/roles/role-permissions/permission-flags/types/SettingsRolePermissionsSettingPermission';
import { getApplicationPermissionFlags } from '@/settings/roles/role-permissions/permission-flags/utils/getApplicationPermissionFlags';
import { type PermissionFlagPermissionType } from 'twenty-shared/application';

export const useTwentyPermissionFlags = (
  permissionType: PermissionFlagPermissionType,
): SettingsRolePermissionsSettingPermission[] => {
  const permissionFlags = useSettingsPermissionFlags();
  const twentyStandardApplicationId = useTwentyStandardApplicationId();

  return getApplicationPermissionFlags({
    permissionFlags,
    applicationId: twentyStandardApplicationId,
    permissionType,
  });
};
