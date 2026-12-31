import { gql } from '@apollo/client';

import { METADATA_SHARING_FRAGMENT } from '@/metadata-sharing/graphql/fragments/metadataSharingFragment';

export const SET_METADATA_SHARE = gql`
  ${METADATA_SHARING_FRAGMENT}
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
      ...MetadataSharingFields
    }
  }
`;
