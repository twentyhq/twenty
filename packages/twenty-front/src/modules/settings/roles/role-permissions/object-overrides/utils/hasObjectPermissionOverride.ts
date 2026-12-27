import { type RoleManifest } from 'twenty-shared/application';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import { SETTINGS_ROLE_RECORDS_GRANT_KEY_BY_OPERATION } from '@/settings/roles/role-permissions/object-overrides/constants/SettingsRoleRecordsGrantKeyByOperation';
import { getObjectRecordsPermissions } from '@/settings/roles/role-permissions/object-overrides/utils/getObjectRecordsPermissions';
import { hasObjectFieldRestriction } from '@/settings/roles/role-permissions/object-overrides/utils/hasObjectFieldRestriction';

export const hasObjectPermissionOverride = (objectReference: {
  role: Pick<RoleManifest, 'recordsPermissions'>;
  objectUniversalIdentifier: string;
}): boolean => {
  const object = getObjectRecordsPermissions(objectReference);

  return (
    Object.values(SETTINGS_ROLE_RECORDS_GRANT_KEY_BY_OPERATION).some(
      (grantKey) => isDefined(object?.[grantKey]),
    ) ||
    hasObjectFieldRestriction(objectReference) ||
    isNonEmptyArray(object?.rowLevelRecordsPermissions)
  );
};
