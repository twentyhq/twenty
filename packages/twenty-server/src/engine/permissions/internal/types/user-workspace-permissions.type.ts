import { type TwentyPermissionFlag } from 'twenty-shared/application';

import { type RoleRecordsPermissions } from 'src/engine/permissions/types/role-records-permissions.type';

export type UserWorkspacePermissions = {
  permissionFlags: Record<TwentyPermissionFlag, boolean>;
  recordsPermissions: RoleRecordsPermissions;
};
