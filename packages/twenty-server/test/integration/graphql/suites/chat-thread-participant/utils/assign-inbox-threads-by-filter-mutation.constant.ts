import { parse } from 'graphql';

export const ASSIGN_INBOX_THREADS_BY_FILTER = parse(`
  mutation AssignInboxThreadsByFilter($filter: JSON!, $assigneeWorkspaceMemberId: UUID) {
    result: assignInboxThreadsByFilter(
      filter: $filter
      assigneeWorkspaceMemberId: $assigneeWorkspaceMemberId
    ) {
      skippedCount
      isContinuingInBackground
    }
  }
`);
