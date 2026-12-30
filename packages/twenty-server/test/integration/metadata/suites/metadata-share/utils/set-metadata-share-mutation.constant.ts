/* @license Enterprise */

import gql from 'graphql-tag';

export const SET_METADATA_SHARE_MUTATION = gql`
  mutation SetMetadataShare(
    $metadata: ShareableMetadataInput!
    $principal: RecordSharePrincipalInput!
    $accessLevel: MetadataShareAccessLevel!
  ) {
    setMetadataShare(
      metadata: $metadata
      principal: $principal
      accessLevel: $accessLevel
    ) {
      shares {
        principalType
        principalId
        accessLevel
      }
    }
  }
`;
