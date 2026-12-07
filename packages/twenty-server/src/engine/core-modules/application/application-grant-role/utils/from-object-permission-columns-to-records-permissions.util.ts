import { OBJECT_PERMISSION_COLUMN_BY_RECORDS_PERMISSION } from 'src/engine/core-modules/application/application-grant-role/constants/object-permission-column-by-records-permission.constant';
import { RECORDS_PERMISSIONS } from 'src/engine/core-modules/application/application-grant-role/constants/records-permissions.constant';
import { type RecordsPermission } from 'src/engine/core-modules/application/application-grant-role/types/records-permission.type';
import { type FlatObjectPermission } from 'src/engine/metadata-modules/flat-object-permission/types/flat-object-permission.type';

export const fromObjectPermissionColumnsToRecordsPermissions = (
  objectPermission: Partial<
    Pick<
      FlatObjectPermission,
      (typeof OBJECT_PERMISSION_COLUMN_BY_RECORDS_PERMISSION)[RecordsPermission]
    >
  >,
): Record<RecordsPermission, boolean | null> =>
  Object.fromEntries(
    RECORDS_PERMISSIONS.map((recordsPermission) => [
      recordsPermission,
      objectPermission[
        OBJECT_PERMISSION_COLUMN_BY_RECORDS_PERMISSION[recordsPermission]
      ] ?? null,
    ]),
  ) as Record<RecordsPermission, boolean | null>;
