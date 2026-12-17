import { gql } from '@apollo/client';

export const GET_TOOL_PERMISSION_FLAGS = gql`
  query GetToolPermissionFlags {
    getToolPermissionFlags {
      id
      universalIdentifier
      applicationId
      key
      label
      description
      icon
    }
  }
`;
