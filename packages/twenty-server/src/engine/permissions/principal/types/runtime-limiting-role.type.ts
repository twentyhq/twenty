import { type AiRunScope } from 'twenty-shared/ai';
import { type PermissionFlagType } from 'twenty-shared/constants';

import { type LimitingRoleRecordsPermissions } from 'src/engine/permissions/internal/types/limiting-role-records-permissions.type';

export type RuntimeLimitingRole = {
  scope: AiRunScope;
  recordsPermissions: LimitingRoleRecordsPermissions;
  permissionFlags: Partial<Record<PermissionFlagType, boolean>>;
};
