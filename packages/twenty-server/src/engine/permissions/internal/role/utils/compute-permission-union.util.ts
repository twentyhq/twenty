import { isNonEmptyArray } from 'twenty-shared/utils';

import { mergeRecordsPermissionsPerRole } from 'src/engine/permissions/internal/role/utils/merge-records-permissions-per-role.util';
import { type RoleRecordsPermissions } from 'src/engine/permissions/types/role-records-permissions.type';

export const computePermissionUnion = (
  recordsPermissionsPerRole: RoleRecordsPermissions[],
): RoleRecordsPermissions =>
  mergeRecordsPermissionsPerRole({
    recordsPermissionsPerRole,
    isGrantedAcrossRoles: (isGrantedByRoles) => isGrantedByRoles.some(Boolean),
    mergeRowLevelRecordsPermissions: (objectRecordsPermissionsPerRole) => {
      const rowLevelRecordsPermissions =
        objectRecordsPermissionsPerRole.flatMap(
          (objectRecordsPermissions) =>
            objectRecordsPermissions?.rowLevelRecordsPermissions ?? [],
        );

      return isNonEmptyArray(rowLevelRecordsPermissions)
        ? rowLevelRecordsPermissions
        : undefined;
    },
  });
