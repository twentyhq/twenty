import { parse } from 'graphql';

export const ARCHIVE_INBOX_THREADS_BY_FILTER = parse(`
  mutation ArchiveAgentChatThreadsByFilter($filter: JSON!, $target: AgentChatInboxActionTarget!) {
    skippedCount: updateAgentChatThreadInboxStateByFilter(
      filter: $filter
      action: ARCHIVE
      target: $target
    )
  }
`);
