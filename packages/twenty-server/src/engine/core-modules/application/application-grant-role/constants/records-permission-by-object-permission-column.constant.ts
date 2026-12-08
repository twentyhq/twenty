import { type ApprovedRecordsPermissions } from 'twenty-shared/application';

import { type ObjectPermissionColumn } from 'src/engine/core-modules/application/application-grant-role/types/object-permission-column.type';

export const RECORDS_PERMISSION_BY_OBJECT_PERMISSION_COLUMN = {
  canReadObjectRecords: 'canReadAllRecords',
  canCreateObjectRecords: 'canCreateAllRecords',
  canUpdateObjectRecords: 'canUpdateAllRecords',
  canSoftDeleteObjectRecords: 'canSoftDeleteAllRecords',
  canDestroyObjectRecords: 'canDestroyAllRecords',
} as const satisfies Record<
  ObjectPermissionColumn,
  keyof ApprovedRecordsPermissions
>;
