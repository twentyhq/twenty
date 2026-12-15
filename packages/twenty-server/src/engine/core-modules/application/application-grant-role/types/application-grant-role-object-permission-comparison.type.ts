import { type ApprovedRecordsPermissions } from 'twenty-shared/application';

import { type GrantRolePermissions } from 'src/engine/core-modules/application/application-grant-role/types/grant-role-permissions.type';

export type ApplicationGrantRoleObjectPermissionComparison = {
  pendingRecordsPermissions: ApprovedRecordsPermissions;
  objectPermissionWithoutPending: GrantRolePermissions['objectPermissions'][number];
};
