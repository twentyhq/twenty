import { type RolePermissionFlagScope } from 'src/engine/metadata-modules/role-permission-flag/types/role-permission-flag-scope.type';
import { isRolePermissionFlagOnOneItem } from 'src/engine/metadata-modules/role-permission-flag/utils/is-role-permission-flag-on-one-item.util';
import {
  type PermissionFlagType,
  SystemPermissionFlag,
} from 'twenty-shared/constants';

import { type PermissionFlagEntity } from 'src/engine/metadata-modules/permission-flag/permission-flag.entity';

export const getRolePermissionFlagUniversalIdentifiers = ({
  rolePermissionFlags,
  permissionFlagById,
}: {
  rolePermissionFlags: {
    flag: PermissionFlagType;
    permissionFlagId: string;
    scope: RolePermissionFlagScope;
  }[];
  permissionFlagById: Map<
    string,
    Pick<PermissionFlagEntity, 'universalIdentifier'>
  >;
}): string[] => [
  ...new Set(
    rolePermissionFlags
      .filter(
        (rolePermissionFlag) =>
          !isRolePermissionFlagOnOneItem(rolePermissionFlag),
      )
      .map(
        ({ flag, permissionFlagId }) =>
          // The permissionFlag relation is stripped until the 2.6.0 upgrade cursor, so fall back to the legacy flag column
          permissionFlagById.get(permissionFlagId)?.universalIdentifier ??
          SystemPermissionFlag[flag],
      ),
  ),
];
