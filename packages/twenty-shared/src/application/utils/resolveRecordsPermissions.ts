import { type RecordsPermissions } from '@/application/recordsPermissionActionType';
import { type RecordsPermissionsGrant } from '@/application/rolePermissionGrantsSchema';
import { resolveCreateGrant } from '@/application/utils/resolveCreateGrant';

// a declared action overrides the default, as an object overrides its role
export const resolveRecordsPermissions = ({
  declared = {},
  defaults,
}: {
  declared?: RecordsPermissionsGrant;
  defaults: RecordsPermissions;
}): RecordsPermissions => ({
  canReadAllRecords: declared.canReadAllRecords ?? defaults.canReadAllRecords,
  canCreateAllRecords:
    resolveCreateGrant(declared) ?? defaults.canCreateAllRecords,
  canUpdateAllRecords:
    declared.canUpdateAllRecords ?? defaults.canUpdateAllRecords,
  canSoftDeleteAllRecords:
    declared.canSoftDeleteAllRecords ?? defaults.canSoftDeleteAllRecords,
  canDestroyAllRecords:
    declared.canDestroyAllRecords ?? defaults.canDestroyAllRecords,
});
