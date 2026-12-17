import { type RoleManifest } from 'twenty-shared/application';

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
      | 'canAccessAllAgentChatChannels'
    >
  >;
