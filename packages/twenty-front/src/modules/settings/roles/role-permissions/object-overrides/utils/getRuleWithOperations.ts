import { type RowLevelRecordsPermissionsManifest } from 'twenty-shared/application';

import { type SettingsRoleObjectPermissionKey } from '@/settings/roles/role-permissions/object-overrides/constants/SettingsRoleObjectPermissionIconConfig';

export const getRuleWithOperations = ({
  rule,
  operations,
}: {
  rule: RowLevelRecordsPermissionsManifest;
  operations: SettingsRoleObjectPermissionKey[];
}): RowLevelRecordsPermissionsManifest => {
  const canUpdateRecords = operations.includes('canUpdateAllRecords');

  return {
    ...rule,
    canReadRecords: operations.includes('canReadAllRecords'),
    canCreateRecords:
      canUpdateRecords === rule.canUpdateRecords
        ? rule.canCreateRecords
        : canUpdateRecords,
    canUpdateRecords,
    canSoftDeleteRecords: operations.includes('canSoftDeleteAllRecords'),
    canDestroyRecords: operations.includes('canDestroyAllRecords'),
  };
};
