import { type Role } from '~/generated-metadata/graphql';

export type FlatRole = Omit<
  Role,
  | 'canAccessAllInboxChannels'
  | 'agents'
  | 'apiKeys'
  | 'workspaceMembers'
  | 'fieldPermissions'
  | 'objectPermissions'
  | 'permissionFlags'
  | 'rowLevelPermissionPredicateGroups'
  | 'rowLevelPermissionPredicates'
>;
