import gql from 'graphql-tag';

export const READ_CHAT_MESSAGES = gql`
  query ReadChatMessages($threadId: UUID!) {
    chatMessages(threadId: $threadId) {
      id
      role
    }
  }
`;
