import { type AiRunScope } from 'twenty-shared/ai';
import { type RoleAccess } from 'twenty-shared/application';

import { type RoleRecordsPermissions } from 'src/engine/permissions/types/role-records-permissions.type';

export type RuntimeLimitingRole = {
  scope: AiRunScope;
  recordsPermissions: RoleRecordsPermissions;
  roleAccess: RoleAccess;
};
