import { gql } from '@apollo/client';

export const APPLICATION_PENDING_PERMISSIONS_FRAGMENT = gql`
  fragment ApplicationPendingPermissionsFields on ApplicationPendingPermissions {
    canReadAllObjectRecords
    canCreateAllObjectRecords
    canUpdateAllObjectRecords
    canSoftDeleteAllObjectRecords
    canDestroyAllObjectRecords
    canUpdateAllSettings
    canAccessAllTools
    canAccessAllAgentChatChannels
    objectPermissions {
      objectMetadataId
      objectUniversalIdentifier
      canReadObjectRecords
      canCreateObjectRecords
      canUpdateObjectRecords
      canSoftDeleteObjectRecords
      canDestroyObjectRecords
    }
    permissionFlagUniversalIdentifiers
  }
`;
