import { gql } from '@apollo/client';

export const GET_APPLICATION_GRANT_ROLE = gql`
  query GetApplicationGrantRole($id: UUID!) {
    getRole(id: $id) {
      id
      canReadAllObjectRecords
      canCreateAllObjectRecords
      canUpdateAllObjectRecords
      canSoftDeleteAllObjectRecords
      canDestroyAllObjectRecords
      objectPermissions {
        objectMetadataId
        canReadObjectRecords
        canCreateObjectRecords
        canUpdateObjectRecords
        canSoftDeleteObjectRecords
        canDestroyObjectRecords
      }
    }
  }
`;
