import { gql } from '@apollo/client';

export const SEND_QUEUED_CHAT_MESSAGES_NOW = gql`
  mutation SendQueuedChatMessagesNow($threadId: UUID!) {
    sendQueuedChatMessagesNow(threadId: $threadId)
  }
`;
