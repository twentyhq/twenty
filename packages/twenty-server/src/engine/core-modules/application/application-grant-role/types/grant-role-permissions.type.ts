import { type ROLE_COLUMN_BY_OBJECT_PERMISSION_COLUMN } from 'src/engine/core-modules/application/application-grant-role/constants/role-column-by-object-permission-column.constant';
import { type ROLE_SETTINGS_COLUMNS } from 'src/engine/core-modules/application/application-grant-role/constants/role-settings-columns.constant';
import { type ObjectPermissionColumn } from 'src/engine/core-modules/application/application-grant-role/types/object-permission-column.type';
import { type FlatObjectPermission } from 'src/engine/metadata-modules/flat-object-permission/types/flat-object-permission.type';
import { type FlatRole } from 'src/engine/metadata-modules/flat-role/types/flat-role.type';

// A role's permission columns with its object permission rows and flags
export type GrantRolePermissions = {
  role: Pick<
    FlatRole,
    | (typeof ROLE_COLUMN_BY_OBJECT_PERMISSION_COLUMN)[ObjectPermissionColumn]
    | (typeof ROLE_SETTINGS_COLUMNS)[number]
  >;
  objectPermissions: Pick<
    FlatObjectPermission,
    'objectMetadataUniversalIdentifier' | ObjectPermissionColumn
  >[];
  permissionFlagUniversalIdentifiers: string[];
};
