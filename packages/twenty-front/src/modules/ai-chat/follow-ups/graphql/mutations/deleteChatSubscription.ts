import { gql } from '@apollo/client';

export const DELETE_CHAT_SUBSCRIPTION = gql`
  mutation DeleteChatSubscription($threadId: UUID!, $id: UUID!) {
    deleteChatSubscription(threadId: $threadId, id: $id)
  }
`;
