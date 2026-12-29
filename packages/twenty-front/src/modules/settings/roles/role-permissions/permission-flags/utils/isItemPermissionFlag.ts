import { type SettingsRolePermissionsSettingPermission } from '@/settings/roles/role-permissions/permission-flags/types/SettingsRolePermissionsSettingPermission';
import {
  ItemPermissionFlag,
  TWENTY_PERMISSION_FLAG_UNIVERSAL_IDENTIFIER,
} from 'twenty-shared/constants';

export const isItemPermissionFlag = ({
  universalIdentifier,
}: Pick<SettingsRolePermissionsSettingPermission, 'universalIdentifier'>) =>
  Object.values(ItemPermissionFlag).some(
    (itemPermissionFlag) =>
      TWENTY_PERMISSION_FLAG_UNIVERSAL_IDENTIFIER[itemPermissionFlag] ===
      universalIdentifier,
  );
