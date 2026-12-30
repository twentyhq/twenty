import { gql } from '@apollo/client';

export const METADATA_SHARING_FRAGMENT = gql`
  fragment MetadataSharingFields on MetadataSharingDTO {
    shares {
      id
      principalId
      principalType
      accessLevel
    }
    roles {
      id
      label
    }
  }
`;
