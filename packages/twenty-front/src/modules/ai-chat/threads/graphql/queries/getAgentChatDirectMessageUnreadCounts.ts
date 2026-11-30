import { gql } from '@apollo/client';

export const GET_AGENT_CHAT_DIRECT_MESSAGE_UNREAD_COUNTS = gql`
  query GetAgentChatDirectMessageUnreadCounts {
    agentChatDirectMessageUnreadCounts {
      threadId
      unreadMessageCount
    }
  }
`;
