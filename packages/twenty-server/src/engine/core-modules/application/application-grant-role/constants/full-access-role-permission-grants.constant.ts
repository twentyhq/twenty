import {
  buildRecordsPermissions,
  type RolePermissionGrants,
} from 'twenty-shared/application';

export const FULL_ACCESS_ROLE_PERMISSION_GRANTS: RolePermissionGrants = {
  recordsPermissions: buildRecordsPermissions(() => true),
  canUpdateAllSettings: true,
  canAccessAllTools: true,
  canAccessAllInboxChannels: true,
  canAccessAllApplications: true,
};
