import { type GrantRolePermissions } from 'src/engine/core-modules/application/application-grant-role/types/grant-role-permissions.type';
import { type ObjectPermissionColumn } from 'src/engine/core-modules/application/application-grant-role/types/object-permission-column.type';

export const getDeclaredObjectPermission = ({
  permissions,
  objectUniversalIdentifier,
  objectPermissionColumn,
}: {
  permissions: GrantRolePermissions;
  objectUniversalIdentifier: string;
  objectPermissionColumn: ObjectPermissionColumn;
}): boolean | null =>
  permissions.objectPermissions.find(
    (objectPermission) =>
      objectPermission.objectMetadataUniversalIdentifier ===
      objectUniversalIdentifier,
  )?.[objectPermissionColumn] ?? null;
