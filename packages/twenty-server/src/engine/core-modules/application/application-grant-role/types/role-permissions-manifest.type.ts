import {
  type AllRecordsPermissionsManifest,
  type RoleManifest,
  type RoleRecordsPermissionsManifest,
} from 'twenty-shared/application';

export type RecordsPermissionAction = keyof AllRecordsPermissionsManifest;

export type RolePermissionsManifest = Pick<
  RoleManifest,
  | 'canUpdateAllSettings'
  | 'canAccessAllTools'
  | 'canAccessAllAgentChatChannels'
  | 'permissionFlagUniversalIdentifiers'
> & {
  recordsPermissions: RoleRecordsPermissionsManifest;
};
