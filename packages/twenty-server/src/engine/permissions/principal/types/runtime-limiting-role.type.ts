import { type RoleAccess } from 'twenty-shared/application';

import { type LimitingRoleRecordsPermissions } from 'src/engine/permissions/internal/types/limiting-role-records-permissions.type';

export type RuntimeLimitingRole = {
  recordsPermissions: LimitingRoleRecordsPermissions;
  roleAccess: RoleAccess;
};
