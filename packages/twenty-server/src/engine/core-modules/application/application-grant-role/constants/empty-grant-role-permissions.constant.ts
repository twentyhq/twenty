import { type GrantRolePermissions } from 'src/engine/core-modules/application/application-grant-role/types/grant-role-permissions.type';

export const EMPTY_GRANT_ROLE_PERMISSIONS: GrantRolePermissions = {
  role: {
    canReadAllObjectRecords: false,
    canCreateAllObjectRecords: false,
    canUpdateAllObjectRecords: false,
    canSoftDeleteAllObjectRecords: false,
    canDestroyAllObjectRecords: false,
    canUpdateAllSettings: false,
    canAccessAllTools: false,
    canAccessAllAgentChatChannels: false,
    canAccessAllApplications: false,
  },
  objectPermissions: [],
  applicationPermissions: [],
  permissionFlagUniversalIdentifiers: [],
};
