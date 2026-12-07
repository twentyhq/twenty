import { type GrantRolePermissions } from 'src/engine/core-modules/application/application-grant-role/types/grant-role-permissions.type';
import { type RecordsPermission } from 'src/engine/core-modules/application/application-grant-role/types/records-permission.type';

export const getDeclaredObjectPermission = ({
  permissions,
  objectUniversalIdentifier,
  recordsPermission,
}: {
  permissions: GrantRolePermissions;
  objectUniversalIdentifier: string;
  recordsPermission: RecordsPermission;
}): boolean | null =>
  permissions.recordsPermissions.objects.find(
    (objectRecordsPermissions) =>
      objectRecordsPermissions.objectUniversalIdentifier ===
      objectUniversalIdentifier,
  )?.[recordsPermission] ?? null;
