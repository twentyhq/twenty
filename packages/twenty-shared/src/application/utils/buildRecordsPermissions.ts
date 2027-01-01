import {
  type RecordsPermissionAction,
  type RecordsPermissions,
} from '@/application/recordsPermissionActionType';

export const buildRecordsPermissions = (
  isGranted: (action: RecordsPermissionAction) => boolean,
): RecordsPermissions => ({
  canReadAllRecords: isGranted('canReadAllRecords'),
  canCreateAllRecords: isGranted('canCreateAllRecords'),
  canUpdateAllRecords: isGranted('canUpdateAllRecords'),
  canSoftDeleteAllRecords: isGranted('canSoftDeleteAllRecords'),
  canDestroyAllRecords: isGranted('canDestroyAllRecords'),
});
