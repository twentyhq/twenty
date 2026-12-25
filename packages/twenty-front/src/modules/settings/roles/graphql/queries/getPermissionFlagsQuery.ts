import { gql } from '@apollo/client';

export const GET_PERMISSION_FLAGS = gql`
  query GetPermissionFlags {
    getPermissionFlags {
      id
      universalIdentifier
      applicationId
      key
      label
      description
      icon
      permissionType
      isRelevantForUsers
      isRelevantForAgents
      isRelevantForApiKeys
      position
    }
  }
`;
