import { type PermissionFlagType } from 'twenty-shared/constants';

import { type RoleRecordsPermissions } from 'src/engine/permissions/types/role-records-permissions.type';

export type RuntimeLimitingRole = {
  recordsPermissions: RoleRecordsPermissions;
  permissionFlags: Partial<Record<PermissionFlagType, boolean>>;
};
