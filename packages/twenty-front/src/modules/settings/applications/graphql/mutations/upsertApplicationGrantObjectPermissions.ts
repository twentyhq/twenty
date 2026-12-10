import { gql } from '@apollo/client';

export const UPSERT_APPLICATION_GRANT_OBJECT_PERMISSIONS = gql`
  mutation UpsertApplicationGrantObjectPermissions(
    $upsertObjectPermissionsInput: UpsertObjectPermissionsInput!
  ) {
    upsertObjectPermissions(
      upsertObjectPermissionsInput: $upsertObjectPermissionsInput
    ) {
      objectMetadataId
    }
  }
`;
