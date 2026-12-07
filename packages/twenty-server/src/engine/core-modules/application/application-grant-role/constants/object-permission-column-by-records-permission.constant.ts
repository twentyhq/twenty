import { type RecordsPermission } from 'src/engine/core-modules/application/application-grant-role/types/records-permission.type';
import { type FlatObjectPermission } from 'src/engine/metadata-modules/flat-object-permission/types/flat-object-permission.type';

export const OBJECT_PERMISSION_COLUMN_BY_RECORDS_PERMISSION = {
  canReadAllRecords: 'canReadObjectRecords',
  canCreateAllRecords: 'canCreateObjectRecords',
  canUpdateAllRecords: 'canUpdateObjectRecords',
  canSoftDeleteAllRecords: 'canSoftDeleteObjectRecords',
  canDestroyAllRecords: 'canDestroyObjectRecords',
} as const satisfies Record<RecordsPermission, keyof FlatObjectPermission>;
