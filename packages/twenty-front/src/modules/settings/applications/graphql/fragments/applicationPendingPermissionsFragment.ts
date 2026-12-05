import { gql } from '@apollo/client';

export const APPLICATION_PENDING_PERMISSIONS_FRAGMENT = gql`
  fragment ApplicationPendingPermissionsFields on ApplicationPendingPermissions {
    recordsPermissions {
      allRecords
      objects {
        objectMetadataId
        objectUniversalIdentifier
        recordsPermissions
      }
    }
    settings
    permissionFlagUniversalIdentifiers
  }
`;
