import { gql } from '@apollo/client';

export const GET_SHARED_ITEMS = gql`
  query GetSharedItems($principal: RecordSharePrincipalInput!) {
    sharedItems(principal: $principal) {
      id
      metadataName
      metadataId
      label
      ownerWorkspaceMemberId
      principalId
      principalType
      accessLevel
    }
  }
`;
