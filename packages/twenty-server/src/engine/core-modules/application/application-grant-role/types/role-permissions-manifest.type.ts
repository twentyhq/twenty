import {
  type RoleManifest,
  type RoleRecordsPermissionsManifest,
} from 'twenty-shared/application';

export type RolePermissionsManifest = Pick<
  RoleManifest,
  | 'canUpdateAllSettings'
  | 'canAccessAllTools'
  | 'canAccessAllAgentChatChannels'
  | 'permissionFlagUniversalIdentifiers'
> & {
  recordsPermissions: RoleRecordsPermissionsManifest;
};
