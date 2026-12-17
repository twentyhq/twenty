import { type LimitingRoleRecordsPermissions } from 'src/engine/permissions/internal/types/limiting-role-records-permissions.type';
import { type ApplicationGrants } from 'src/engine/permissions/role/types/application-grants.type';
import { type PermissionFlagGrants } from 'src/engine/permissions/role/types/permission-flag-grants.type';

export type RuntimeLimitingRole = {
  recordsPermissions: LimitingRoleRecordsPermissions;
  permissionFlagGrants: PermissionFlagGrants;
  applicationGrants: ApplicationGrants;
};
