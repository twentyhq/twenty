import { SETTINGS_ROLE_OBJECT_LEVEL_PERMISSION_TO_ROLE_OBJECT_PERMISSION_MAPPING } from '@/settings/roles/role-permissions/object-overrides/constants/SettingsRoleObjectLevelPermissionToRoleObjectPermissionMapping';
import { SETTINGS_ROLE_OBJECT_PERMISSION_KEYS } from '@/settings/roles/role-permissions/object-overrides/constants/SettingsRoleObjectPermissionKeys';
import { type getAllObjectsPermissions } from '@/settings/roles/role-permissions/object-overrides/utils/getAllObjectsPermissions';

export const getAllObjectsOperations = (
  role: ReturnType<typeof getAllObjectsPermissions>,
) =>
  SETTINGS_ROLE_OBJECT_PERMISSION_KEYS.filter(
    (operation) =>
      role[
        SETTINGS_ROLE_OBJECT_LEVEL_PERMISSION_TO_ROLE_OBJECT_PERMISSION_MAPPING[
          operation
        ]
      ],
  );
