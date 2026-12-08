import { ROLE_COLUMN_BY_OBJECT_PERMISSION_COLUMN } from 'src/engine/core-modules/application/application-grant-role/constants/role-column-by-object-permission-column.constant';
import { ROLE_SETTINGS_COLUMNS } from 'src/engine/core-modules/application/application-grant-role/constants/role-settings-columns.constant';

export const ROLE_PERMISSION_COLUMNS = [
  ...Object.values(ROLE_COLUMN_BY_OBJECT_PERMISSION_COLUMN),
  ...ROLE_SETTINGS_COLUMNS,
];
