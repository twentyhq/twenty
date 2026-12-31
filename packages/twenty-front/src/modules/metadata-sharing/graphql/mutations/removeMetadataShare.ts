import { gql } from '@apollo/client';

import { METADATA_SHARING_FRAGMENT } from '@/metadata-sharing/graphql/fragments/metadataSharingFragment';

export const REMOVE_METADATA_SHARE = gql`
  ${METADATA_SHARING_FRAGMENT}
  mutation RemoveMetadataShare(
    $metadata: ShareableMetadataInput!
    $principal: RecordSharePrincipalInput!
  ) {
    removeMetadataShare(metadata: $metadata, principal: $principal) {
      ...MetadataSharingFields
    }
  }
`;
