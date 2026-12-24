import {
  type RoleManifest,
  type RoleRecordsPermissionsManifest,
} from 'twenty-shared/application';

export type PermissionSummaryRole = Partial<
  Pick<
    RoleManifest,
    | 'canUpdateAllSettings'
    | 'canAccessAllTools'
    | 'canAccessAllInboxChannels'
    | 'canAccessAllAgentChatChannels'
    | 'canAccessAllApplications'
    | 'applicationPermissions'
    | 'permissionFlagUniversalIdentifiers'
  >
> & {
  recordsPermissions: RoleRecordsPermissionsManifest;
};
