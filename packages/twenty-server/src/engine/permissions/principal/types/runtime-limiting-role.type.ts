import { type RoleAccess } from 'twenty-shared/application';

import { type RoleRecordsPermissions } from 'src/engine/permissions/types/role-records-permissions.type';

export type RuntimeLimitingRole = {
  recordsPermissions: RoleRecordsPermissions;
  roleAccess: RoleAccess;
};
