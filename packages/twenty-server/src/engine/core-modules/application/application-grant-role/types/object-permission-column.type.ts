import { type ROLE_COLUMN_BY_OBJECT_PERMISSION_COLUMN } from 'src/engine/core-modules/application/application-grant-role/constants/role-column-by-object-permission-column.constant';

export type ObjectPermissionColumn =
  keyof typeof ROLE_COLUMN_BY_OBJECT_PERMISSION_COLUMN;
