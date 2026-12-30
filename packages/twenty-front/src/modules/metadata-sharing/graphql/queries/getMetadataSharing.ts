import { gql } from '@apollo/client';

import { METADATA_SHARING_FRAGMENT } from '@/metadata-sharing/graphql/fragments/metadataSharingFragment';

export const GET_METADATA_SHARING = gql`
  ${METADATA_SHARING_FRAGMENT}
  query GetMetadataSharing($metadata: ShareableMetadataInput!) {
    metadataSharing(metadata: $metadata) {
      ...MetadataSharingFields
    }
  }
`;
