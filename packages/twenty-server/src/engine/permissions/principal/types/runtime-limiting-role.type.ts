import { type AiRunScope } from 'twenty-shared/ai';
import { type PermissionFlagType } from 'twenty-shared/constants';

import { type RoleRecordsPermissions } from 'src/engine/permissions/types/role-records-permissions.type';

export type RuntimeLimitingRole = {
  scope: AiRunScope;
  recordsPermissions: RoleRecordsPermissions;
  permissionFlags: Partial<Record<PermissionFlagType, boolean>>;
};
