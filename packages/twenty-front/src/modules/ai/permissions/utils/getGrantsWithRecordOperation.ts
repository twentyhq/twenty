import { type RoleRecordsPermissionsManifest } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { type SettingsRoleObjectPermissionKey } from '@/settings/roles/role-permissions/object-overrides/constants/SettingsRoleObjectPermissionIconConfig';
import { SETTINGS_ROLE_OBJECT_PERMISSION_KEYS } from '@/settings/roles/role-permissions/object-overrides/constants/SettingsRoleObjectPermissionKeys';
import { getRecordsGrantWithOperations } from '@/settings/roles/role-permissions/object-overrides/utils/getRecordsGrantWithOperations';
import { getRoleWithObjectOperations } from '@/settings/roles/role-permissions/object-overrides/utils/getRoleWithObjectOperations';

export const getGrantsWithRecordOperation = <
  TGrants extends { recordsPermissions?: RoleRecordsPermissionsManifest },
>({
  grants,
  operation,
  isEnabled,
  objectUniversalIdentifier,
}: {
  grants: TGrants;
  operation: SettingsRoleObjectPermissionKey;
  isEnabled: boolean;
  objectUniversalIdentifier?: string;
}): TGrants => {
  const changedOperations = SETTINGS_ROLE_OBJECT_PERMISSION_KEYS.filter(
    (key) =>
      key === operation ||
      (isEnabled
        ? key === 'canReadAllRecords'
        : operation === 'canReadAllRecords'),
  );
  const operations = isEnabled ? changedOperations : [];

  if (isDefined(objectUniversalIdentifier)) {
    return getRoleWithObjectOperations({
      role: grants,
      objectUniversalIdentifier,
      operations,
      changedOperations,
    });
  }

  return {
    ...grants,
    recordsPermissions: getRecordsGrantWithOperations({
      recordsGrant: grants.recordsPermissions ?? {},
      operations,
      changedOperations,
    }),
  };
};
