import { parse } from 'graphql';

export const ASSIGN_INBOX_THREADS_BY_FILTER = parse(`
  mutation AssignInboxThreadsByFilter($filter: JSON!, $assigneeWorkspaceMemberId: UUID) {
    skippedCount: assignInboxThreadsByFilter(
      filter: $filter
      assigneeWorkspaceMemberId: $assigneeWorkspaceMemberId
    )
  }
`);
