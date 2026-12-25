export const RECORDS_PERMISSION_ACTIONS = [
  'canReadAllRecords',
  'canCreateAllRecords',
  'canUpdateAllRecords',
  'canSoftDeleteAllRecords',
  'canDestroyAllRecords',
] as const;

export type RecordsPermissionAction =
  (typeof RECORDS_PERMISSION_ACTIONS)[number];

export type RecordsPermissions = Record<RecordsPermissionAction, boolean>;
