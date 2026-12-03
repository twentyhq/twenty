import { type ApplicationGrantRolePermissions } from 'src/engine/core-modules/application/application-grant-role/types/application-grant-role-permissions.type';

export const EMPTY_APPLICATION_GRANT_ROLE_PERMISSIONS: ApplicationGrantRolePermissions =
  {
    canUpdateAllSettings: false,
    canAccessAllTools: false,
    canAccessAllAgentChatChannels: false,
    recordsPermissions: {
      canReadAllRecords: false,
      canCreateAllRecords: false,
      canUpdateAllRecords: false,
      canSoftDeleteAllRecords: false,
      canDestroyAllRecords: false,
      objects: [],
    },
    permissionFlagUniversalIdentifiers: [],
  };
