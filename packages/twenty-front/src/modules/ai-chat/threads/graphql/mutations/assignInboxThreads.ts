import { gql } from '@apollo/client';

export const ASSIGN_INBOX_THREADS = gql`
  mutation AssignInboxThreads(
    $threadIds: [UUID!]!
    $assigneeWorkspaceMemberId: UUID
  ) {
    assignAgentChatThreads(
      threadIds: $threadIds
      assigneeWorkspaceMemberId: $assigneeWorkspaceMemberId
    )
  }
`;
