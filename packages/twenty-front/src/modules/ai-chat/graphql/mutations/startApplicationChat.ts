import { gql } from '@apollo/client';

export const START_APPLICATION_CHAT = gql`
  mutation StartApplicationChat($text: String!, $modelId: String) {
    startApplicationChat(text: $text, modelId: $modelId) {
      id
      title
      createdAt
      updatedAt
    }
  }
`;
