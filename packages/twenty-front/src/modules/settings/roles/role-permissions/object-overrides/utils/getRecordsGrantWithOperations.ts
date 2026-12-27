import { type RecordsPermissionsGrant } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { type SettingsRoleObjectPermissionKey } from '@/settings/roles/role-permissions/object-overrides/constants/SettingsRoleObjectPermissionIconConfig';
import { SETTINGS_ROLE_OBJECT_PERMISSION_KEYS } from '@/settings/roles/role-permissions/object-overrides/constants/SettingsRoleObjectPermissionKeys';
import { SETTINGS_ROLE_RECORDS_GRANT_KEY_BY_OPERATION } from '@/settings/roles/role-permissions/object-overrides/constants/SettingsRoleRecordsGrantKeyByOperation';

export const getRecordsGrantWithOperations = <
  TRecordsGrant extends RecordsPermissionsGrant,
>({
  recordsGrant,
  operations,
  changedOperations = SETTINGS_ROLE_OBJECT_PERMISSION_KEYS,
}: {
  recordsGrant: TRecordsGrant;
  operations: SettingsRoleObjectPermissionKey[];
  changedOperations?: SettingsRoleObjectPermissionKey[];
}): TRecordsGrant => {
  const nextRecordsGrant = { ...recordsGrant };

  for (const operation of changedOperations) {
    nextRecordsGrant[SETTINGS_ROLE_RECORDS_GRANT_KEY_BY_OPERATION[operation]] =
      operations.includes(operation);
  }

  // No screen shows the create grant: it follows edit when edit changes
  if (
    isDefined(recordsGrant.canCreateAllRecords) &&
    nextRecordsGrant.canUpdateAllRecords !== recordsGrant.canUpdateAllRecords
  ) {
    nextRecordsGrant.canCreateAllRecords = nextRecordsGrant.canUpdateAllRecords;
  }

  return nextRecordsGrant;
};
