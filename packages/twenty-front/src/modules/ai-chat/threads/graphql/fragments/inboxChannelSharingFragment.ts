import { gql } from '@apollo/client';

export const INBOX_CHANNEL_SHARING_FRAGMENT = gql`
  fragment InboxChannelSharingFields on AgentChatChannelSharing {
    roles {
      id
      label
    }
    shares {
      id
      principalType
      principalId
      rowCause
      hasAiAccess
    }
  }
`;
