import { type ApprovedRecordsPermissions } from 'twenty-shared/application';

import { type GrantRoleObjectRecordsPermissions } from 'src/engine/core-modules/application/application-grant-role/types/grant-role-permissions.type';

export type ApplicationGrantRoleObjectPermissionComparison = {
  pendingRecordsPermissions: ApprovedRecordsPermissions;
  objectRecordsPermissionsWithoutPending: GrantRoleObjectRecordsPermissions;
};
