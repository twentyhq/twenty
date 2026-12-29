import { gql } from '@apollo/client';

export const DELETE_CHAT_FOLLOW_UP = gql`
  mutation DeleteChatFollowUp($threadId: UUID!, $id: UUID!) {
    deleteChatFollowUp(threadId: $threadId, id: $id)
  }
`;
