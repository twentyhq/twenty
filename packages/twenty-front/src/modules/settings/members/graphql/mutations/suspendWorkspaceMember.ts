import { gql } from '@apollo/client';

export const SUSPEND_WORKSPACE_MEMBER = gql`
  mutation SuspendWorkspaceMember($workspaceMemberId: UUID!) {
    suspendWorkspaceMember(workspaceMemberId: $workspaceMemberId) {
      id
      suspendedAt
    }
  }
`;
