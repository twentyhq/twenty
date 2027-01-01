import { PERMISSION_FLAG_TYPES_MADE_OF_ACTIONS } from '@/settings/roles/role-permissions/permission-flags/constants/PermissionFlagTypesMadeOfActions';
import { type SettingsRolePermissionsSettingPermission } from '@/settings/roles/role-permissions/permission-flags/types/SettingsRolePermissionsSettingPermission';
import { isItemPermissionFlag } from '@/settings/roles/role-permissions/permission-flags/utils/isItemPermissionFlag';
import { TWENTY_PERMISSION_FLAG_UNIVERSAL_IDENTIFIER } from 'twenty-shared/constants';

// A workspace that has no action flags yet keeps the broad checkboxes
export const getPermissionFlagsWithoutItemActions = (
  permissionFlags: SettingsRolePermissionsSettingPermission[],
): SettingsRolePermissionsSettingPermission[] => {
  if (!permissionFlags.some(isItemPermissionFlag)) {
    return permissionFlags;
  }

  const broadUniversalIdentifiers: string[] =
    PERMISSION_FLAG_TYPES_MADE_OF_ACTIONS.map(
      (permissionFlagType) =>
        TWENTY_PERMISSION_FLAG_UNIVERSAL_IDENTIFIER[permissionFlagType],
    );

  return permissionFlags.filter(
    (permissionFlag) =>
      !isItemPermissionFlag(permissionFlag) &&
      !broadUniversalIdentifiers.includes(permissionFlag.universalIdentifier),
  );
};
