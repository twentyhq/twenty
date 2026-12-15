import { gql } from '@apollo/client';

export const UPDATE_AGENT_CHAT_THREAD_CHANNEL_INBOX_STATE = gql`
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
