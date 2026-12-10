import { gql } from '@apollo/client';

export const UPDATE_APPLICATION_GRANT_ROLE = gql`
  mutation UpdateApplicationGrantRole($updateRoleInput: UpdateRoleInput!) {
    updateOneRole(updateRoleInput: $updateRoleInput) {
      id
    }
  }
`;
