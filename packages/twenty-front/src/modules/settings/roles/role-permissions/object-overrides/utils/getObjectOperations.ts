import { type RoleManifest } from 'twenty-shared/application';

import { type SettingsRoleObjectPermissionKey } from '@/settings/roles/role-permissions/object-overrides/constants/SettingsRoleObjectPermissionIconConfig';
import { SETTINGS_ROLE_OBJECT_PERMISSION_KEYS } from '@/settings/roles/role-permissions/object-overrides/constants/SettingsRoleObjectPermissionKeys';
import { SETTINGS_ROLE_RECORDS_GRANT_KEY_BY_OPERATION } from '@/settings/roles/role-permissions/object-overrides/constants/SettingsRoleRecordsGrantKeyByOperation';
import { getObjectRecordsPermissions } from '@/settings/roles/role-permissions/object-overrides/utils/getObjectRecordsPermissions';

// Without an object, the operations every object gets by default
export const getObjectOperations = ({
  role,
  objectUniversalIdentifier,
  disabledOperations = [],
}: {
  role: Pick<RoleManifest, 'recordsPermissions'>;
  objectUniversalIdentifier?: string;
  disabledOperations?: SettingsRoleObjectPermissionKey[];
}): SettingsRoleObjectPermissionKey[] => {
  const object = getObjectRecordsPermissions({
    role,
    objectUniversalIdentifier,
  });

  return SETTINGS_ROLE_OBJECT_PERMISSION_KEYS.filter((operation) => {
    const grantKey = SETTINGS_ROLE_RECORDS_GRANT_KEY_BY_OPERATION[operation];

    return (
      !disabledOperations.includes(operation) &&
      (object?.[grantKey] ?? role.recordsPermissions[grantKey] ?? false)
    );
  });
};
