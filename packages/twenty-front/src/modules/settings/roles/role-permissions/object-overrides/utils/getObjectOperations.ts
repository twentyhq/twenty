import { type RoleRecordsPermissionsManifest } from 'twenty-shared/application';

import { type SettingsRoleObjectPermissionKey } from '@/settings/roles/role-permissions/object-overrides/constants/SettingsRoleObjectPermissionIconConfig';
import { SETTINGS_ROLE_OBJECT_PERMISSION_KEYS } from '@/settings/roles/role-permissions/object-overrides/constants/SettingsRoleObjectPermissionKeys';
import { getObjectRecordsPermissions } from '@/settings/roles/role-permissions/object-overrides/utils/getObjectRecordsPermissions';

export const getObjectOperations = ({
  role,
  objectUniversalIdentifier,
  disabledOperations = [],
}: {
  role: { recordsPermissions?: RoleRecordsPermissionsManifest };
  objectUniversalIdentifier?: string;
  disabledOperations?: SettingsRoleObjectPermissionKey[];
}): SettingsRoleObjectPermissionKey[] => {
  const object = getObjectRecordsPermissions({
    role,
    objectUniversalIdentifier,
  });

  return SETTINGS_ROLE_OBJECT_PERMISSION_KEYS.filter(
    (operation) =>
      !disabledOperations.includes(operation) &&
      (object?.[operation] ?? role.recordsPermissions?.[operation] ?? false),
  );
};
