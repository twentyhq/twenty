import { gql } from '@apollo/client';

export const REACTIVATE_WORKSPACE_MEMBER = gql`
  mutation ReactivateWorkspaceMember($workspaceMemberId: UUID!) {
    reactivateWorkspaceMember(workspaceMemberId: $workspaceMemberId) {
      id
      suspendedAt
    }
  }
`;
