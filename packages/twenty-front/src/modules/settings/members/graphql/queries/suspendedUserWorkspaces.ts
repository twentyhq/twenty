import { gql } from '@apollo/client';

export const SUSPENDED_USER_WORKSPACES = gql`
  query SuspendedUserWorkspaces {
    suspendedUserWorkspaces {
      id
      userId
      suspendedAt
    }
  }
`;
