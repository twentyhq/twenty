import { gql } from '@apollo/client';

export const APPLICATION_PENDING_PERMISSIONS_FRAGMENT = gql`
  fragment ApplicationPendingPermissionsFields on ApplicationPendingPermissions {
    recordsPermissions {
      canReadAllRecords
      canCreateAllRecords
      canUpdateAllRecords
      canSoftDeleteAllRecords
      canDestroyAllRecords
      objects {
        objectMetadataId
        objectUniversalIdentifier
        canReadAllRecords
        canCreateAllRecords
        canUpdateAllRecords
        canSoftDeleteAllRecords
        canDestroyAllRecords
      }
    }
    canUpdateAllSettings
    canAccessAllTools
    canAccessAllInboxChannels: canAccessAllAgentChatChannels
    canAccessAllApplications
    applicationPermissions {
      applicationUniversalIdentifier
      canAccessApplication
      canAccessAllPermissionFlags
    }
    permissionFlagUniversalIdentifiers
  }
`;
