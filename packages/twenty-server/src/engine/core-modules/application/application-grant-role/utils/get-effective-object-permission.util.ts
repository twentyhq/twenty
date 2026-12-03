import { ROLE_COLUMN_BY_OBJECT_PERMISSION_COLUMN } from 'src/engine/core-modules/application/application-grant-role/constants/role-column-by-object-permission-column.constant';
import { type GrantRolePermissions } from 'src/engine/core-modules/application/application-grant-role/types/grant-role-permissions.type';
import { type ObjectPermissionColumn } from 'src/engine/core-modules/application/application-grant-role/types/object-permission-column.type';
import { getDeclaredObjectPermission } from 'src/engine/core-modules/application/application-grant-role/utils/get-declared-object-permission.util';

export const getEffectiveObjectPermission = ({
  permissions,
  objectUniversalIdentifier,
  objectPermissionColumn,
}: {
  permissions: GrantRolePermissions;
  objectUniversalIdentifier: string;
  objectPermissionColumn: ObjectPermissionColumn;
}): boolean =>
  getDeclaredObjectPermission({
    permissions,
    objectUniversalIdentifier,
    objectPermissionColumn,
  }) ??
  permissions.role[
    ROLE_COLUMN_BY_OBJECT_PERMISSION_COLUMN[objectPermissionColumn]
  ];
