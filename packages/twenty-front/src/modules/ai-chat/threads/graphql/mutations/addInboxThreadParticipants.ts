import { gql } from '@apollo/client';

export const ADD_INBOX_THREAD_PARTICIPANTS = gql`
  mutation AddAgentChatThreadParticipants(
    $input: AddAgentChatThreadParticipantsInput!
  ) {
    addAgentChatThreadParticipants(input: $input)
  }
`;
