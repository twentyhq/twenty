import { parse } from 'graphql';

export const SNOOZE_INBOX_THREADS_BY_FILTER = parse(`
  mutation SnoozeAgentChatThreadsByFilter($filter: JSON!, $target: AgentChatInboxActionTarget!, $snoozedUntil: DateTime!) {
    result: updateAgentChatThreadInboxStateByFilter(
      filter: $filter
      action: SNOOZE
      target: $target
      snoozedUntil: $snoozedUntil
    ) {
      skippedCount
      isContinuingInBackground
    }
  }
`);
