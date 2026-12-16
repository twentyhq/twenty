import { gql } from '@apollo/client';

export const ASSIGN_INBOX_THREADS_BY_FILTER = gql`
  mutation AssignInboxThreadsByFilter(
    $assigneeWorkspaceMemberId: UUID
    $filter: JSON!
  ) {
    skippedCount: assignInboxThreadsByFilter(
      assigneeWorkspaceMemberId: $assigneeWorkspaceMemberId
      filter: $filter
    )
  }
`;
