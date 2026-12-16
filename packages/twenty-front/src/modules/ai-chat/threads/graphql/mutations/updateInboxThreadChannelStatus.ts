import { gql } from '@apollo/client';

export const UPDATE_INBOX_THREAD_CHANNEL_STATUS = gql`
  mutation UpdateAgentChatThreadChannelInboxState(
    $threadIds: [UUID!]!
    $action: AgentChatInboxAction!
    $snoozedUntil: DateTime
  ) {
    updateAgentChatThreadChannelInboxState(
      threadIds: $threadIds
      action: $action
      snoozedUntil: $snoozedUntil
    )
  }
`;
