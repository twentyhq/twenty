import {
  type LegacyCompliantRoleManifest,
  type RoleManifest,
} from 'twenty-shared/application';

export type GrantApprovalRoleRequest = Pick<
  RoleManifest,
  'recordsPermissions'
> &
  Partial<
    Pick<
      RoleManifest,
      | 'permissionFlagUniversalIdentifiers'
      | 'canUpdateAllSettings'
      | 'canAccessAllTools'
      | 'canAccessAllInboxChannels'
    >
  > &
  Pick<LegacyCompliantRoleManifest, 'canAccessAllAgentChatChannels'>;
