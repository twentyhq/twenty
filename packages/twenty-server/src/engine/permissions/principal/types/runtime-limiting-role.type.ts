import { type AiRunScope } from 'twenty-shared/ai';
import { type RoleAccess } from 'twenty-shared/application';

import { type LimitingRoleRecordsPermissions } from 'src/engine/permissions/internal/types/limiting-role-records-permissions.type';

export type RuntimeLimitingRole = {
  scope: AiRunScope;
  recordsPermissions: LimitingRoleRecordsPermissions;
  roleAccess: RoleAccess;
};
