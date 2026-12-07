import { ApplicationRecordsPermission } from 'src/engine/core-modules/application/application-grant-role/enums/application-records-permission.enum';
import { type ObjectPermissionColumn } from 'src/engine/core-modules/application/application-grant-role/types/object-permission-column.type';

export const RECORDS_PERMISSION_BY_OBJECT_PERMISSION_COLUMN = {
  canReadObjectRecords: ApplicationRecordsPermission.CAN_READ_ALL_RECORDS,
  canCreateObjectRecords: ApplicationRecordsPermission.CAN_CREATE_ALL_RECORDS,
  canUpdateObjectRecords: ApplicationRecordsPermission.CAN_UPDATE_ALL_RECORDS,
  canSoftDeleteObjectRecords:
    ApplicationRecordsPermission.CAN_SOFT_DELETE_ALL_RECORDS,
  canDestroyObjectRecords: ApplicationRecordsPermission.CAN_DESTROY_ALL_RECORDS,
} as const satisfies Record<
  ObjectPermissionColumn,
  ApplicationRecordsPermission
>;
