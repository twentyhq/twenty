import { type RecordsPermission } from 'src/engine/core-modules/application/application-grant-role/types/records-permission.type';
import { type FlatRole } from 'src/engine/metadata-modules/flat-role/types/flat-role.type';

export const ROLE_COLUMN_BY_RECORDS_PERMISSION = {
  canReadAllRecords: 'canReadAllObjectRecords',
  canCreateAllRecords: 'canCreateAllObjectRecords',
  canUpdateAllRecords: 'canUpdateAllObjectRecords',
  canSoftDeleteAllRecords: 'canSoftDeleteAllObjectRecords',
  canDestroyAllRecords: 'canDestroyAllObjectRecords',
} as const satisfies Record<RecordsPermission, keyof FlatRole>;
