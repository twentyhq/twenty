import { gql } from '@apollo/client';

export const UPDATE_INBOX_THREAD_STATUS_BY_FILTER = gql`
  mutation UpdateAgentChatThreadInboxStateByFilter(
    $action: AgentChatInboxAction!
    $filter: JSON!
    $snoozedUntil: DateTime
    $target: AgentChatInboxActionTarget!
  ) {
    skippedCount: updateAgentChatThreadInboxStateByFilter(
      action: $action
      filter: $filter
      snoozedUntil: $snoozedUntil
      target: $target
    )
  }
`;
