import { type PermissionFlagType } from 'twenty-shared/constants';

import { type RoleAccess } from 'src/engine/permissions/role/types/role-access.type';
import { isPermissionFlagGrantedByRoleAccess } from 'src/engine/permissions/role/utils/is-permission-flag-granted-by-role-access.util';
import { toSystemPermissionFlagReference } from 'src/engine/permissions/role/utils/to-system-permission-flag-reference.util';

export const buildIsPermissionFlagGranted =
  (roleAccess: RoleAccess): ((permissionFlag: PermissionFlagType) => boolean) =>
  (permissionFlag) =>
    isPermissionFlagGrantedByRoleAccess({
      roleAccess,
      permissionFlag: toSystemPermissionFlagReference(permissionFlag),
    });
