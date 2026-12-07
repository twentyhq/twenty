import { type GrantRolePermissions } from 'src/engine/core-modules/application/application-grant-role/types/grant-role-permissions.type';
import { type RecordsPermission } from 'src/engine/core-modules/application/application-grant-role/types/records-permission.type';
import { getDeclaredObjectPermission } from 'src/engine/core-modules/application/application-grant-role/utils/get-declared-object-permission.util';

export const getEffectiveObjectPermission = ({
  permissions,
  objectUniversalIdentifier,
  recordsPermission,
}: {
  permissions: GrantRolePermissions;
  objectUniversalIdentifier: string;
  recordsPermission: RecordsPermission;
}): boolean =>
  getDeclaredObjectPermission({
    permissions,
    objectUniversalIdentifier,
    recordsPermission,
  }) ?? permissions.recordsPermissions[recordsPermission];
