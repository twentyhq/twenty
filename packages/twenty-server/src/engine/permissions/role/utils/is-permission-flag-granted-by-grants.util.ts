import { type PermissionFlagGrants } from 'src/engine/permissions/role/types/permission-flag-grants.type';
import { type PermissionFlagReference } from 'src/engine/permissions/role/types/permission-flag-reference.type';
import { hasRoleWideAccessToPermissionFlag } from 'src/engine/permissions/role/utils/has-role-wide-access-to-permission-flag.util';

export const isPermissionFlagGrantedByGrants = ({
  permissionFlagGrants,
  permissionFlag,
}: {
  permissionFlagGrants: PermissionFlagGrants;
  permissionFlag: PermissionFlagReference;
}): boolean =>
  hasRoleWideAccessToPermissionFlag({
    role: permissionFlagGrants,
    permissionType: permissionFlag.permissionType,
  }) ||
  permissionFlagGrants.permissionFlagUniversalIdentifiers.includes(
    permissionFlag.universalIdentifier,
  );
