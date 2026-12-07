import { OBJECT_PERMISSION_COLUMN_BY_RECORDS_PERMISSION } from 'src/engine/core-modules/application/application-grant-role/constants/object-permission-column-by-records-permission.constant';
import { RECORDS_PERMISSIONS } from 'src/engine/core-modules/application/application-grant-role/constants/records-permissions.constant';
import { type RecordsPermission } from 'src/engine/core-modules/application/application-grant-role/types/records-permission.type';
import { type FlatObjectPermission } from 'src/engine/metadata-modules/flat-object-permission/types/flat-object-permission.type';

export const fromRecordsPermissionsToObjectPermissionColumns = (
  recordsPermissions: Record<RecordsPermission, boolean | null>,
): Pick<
  FlatObjectPermission,
  (typeof OBJECT_PERMISSION_COLUMN_BY_RECORDS_PERMISSION)[RecordsPermission]
> =>
  Object.fromEntries(
    RECORDS_PERMISSIONS.map((recordsPermission) => [
      OBJECT_PERMISSION_COLUMN_BY_RECORDS_PERMISSION[recordsPermission],
      recordsPermissions[recordsPermission],
    ]),
  ) as Pick<
    FlatObjectPermission,
    (typeof OBJECT_PERMISSION_COLUMN_BY_RECORDS_PERMISSION)[RecordsPermission]
  >;
