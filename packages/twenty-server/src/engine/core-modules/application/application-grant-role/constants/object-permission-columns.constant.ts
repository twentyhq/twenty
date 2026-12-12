import { ROLE_COLUMN_BY_OBJECT_PERMISSION_COLUMN } from 'src/engine/core-modules/application/application-grant-role/constants/role-column-by-object-permission-column.constant';
import { type ObjectPermissionColumn } from 'src/engine/core-modules/application/application-grant-role/types/object-permission-column.type';

export const OBJECT_PERMISSION_COLUMNS = Object.keys(
  ROLE_COLUMN_BY_OBJECT_PERMISSION_COLUMN,
) as ObjectPermissionColumn[];
