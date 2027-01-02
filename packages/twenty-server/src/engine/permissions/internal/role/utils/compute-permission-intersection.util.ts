import { isDefined } from 'twenty-shared/utils';

import { intersectRowLevelRecordsPermissions } from 'src/engine/permissions/internal/role/utils/intersect-row-level-records-permissions.util';
import { mergeRecordsPermissionsPerRole } from 'src/engine/permissions/internal/role/utils/merge-records-permissions-per-role.util';
import { type RoleRecordsPermissions } from 'src/engine/permissions/types/role-records-permissions.type';

export const computePermissionIntersection = (
  recordsPermissionsPerRole: RoleRecordsPermissions[],
): RoleRecordsPermissions =>
  mergeRecordsPermissionsPerRole({
    recordsPermissionsPerRole,
    isGrantedAcrossRoles: (isGrantedByRoles) => isGrantedByRoles.every(Boolean),
    // An empty list still marks the object as restricted by rules
    mergeRowLevelRecordsPermissions: (objectRecordsPermissionsPerRole) =>
      objectRecordsPermissionsPerRole.some((objectRecordsPermissions) =>
        isDefined(objectRecordsPermissions?.rowLevelRecordsPermissions),
      )
        ? intersectRowLevelRecordsPermissions(objectRecordsPermissionsPerRole)
        : undefined,
  });
