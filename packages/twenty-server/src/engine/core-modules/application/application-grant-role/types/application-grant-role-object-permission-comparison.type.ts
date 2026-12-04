import { type ApplicationRecordsPermission } from 'src/engine/core-modules/application/application-grant-role/enums/application-records-permission.enum';
import { type GrantRolePermissions } from 'src/engine/core-modules/application/application-grant-role/types/grant-role-permissions.type';

export type ApplicationGrantRoleObjectPermissionComparison = {
  pendingRecordsPermissions: ApplicationRecordsPermission[];
  objectPermissionWithoutPending: GrantRolePermissions['objectPermissions'][number];
};
