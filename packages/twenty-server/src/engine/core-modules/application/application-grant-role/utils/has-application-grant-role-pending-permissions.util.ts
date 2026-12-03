import { isNonEmptyArray } from 'twenty-shared/utils';

import { type GrantRolePermissions } from 'src/engine/core-modules/application/application-grant-role/types/grant-role-permissions.type';

export const hasApplicationGrantRolePendingPermissions = (
  pendingPermissions: GrantRolePermissions,
): boolean =>
  Object.values(pendingPermissions.role).some(Boolean) ||
  isNonEmptyArray(pendingPermissions.objectPermissions) ||
  isNonEmptyArray(pendingPermissions.permissionFlagUniversalIdentifiers);
