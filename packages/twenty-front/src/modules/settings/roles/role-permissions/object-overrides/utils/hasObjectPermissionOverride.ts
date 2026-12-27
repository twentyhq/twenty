import { type RoleManifest } from 'twenty-shared/application';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import { SETTINGS_ROLE_OBJECT_PERMISSION_KEYS } from '@/settings/roles/role-permissions/object-overrides/constants/SettingsRoleObjectPermissionKeys';
import { getObjectRecordsPermissions } from '@/settings/roles/role-permissions/object-overrides/utils/getObjectRecordsPermissions';
import { hasObjectFieldRestriction } from '@/settings/roles/role-permissions/object-overrides/utils/hasObjectFieldRestriction';

export const hasObjectPermissionOverride = (objectReference: {
  role: Pick<RoleManifest, 'recordsPermissions'>;
  objectUniversalIdentifier: string;
}): boolean => {
  const object = getObjectRecordsPermissions(objectReference);

  return (
    SETTINGS_ROLE_OBJECT_PERMISSION_KEYS.some((operation) =>
      isDefined(object?.[operation]),
    ) ||
    hasObjectFieldRestriction(objectReference) ||
    isNonEmptyArray(object?.rowLevelRecordsPermissions)
  );
};
