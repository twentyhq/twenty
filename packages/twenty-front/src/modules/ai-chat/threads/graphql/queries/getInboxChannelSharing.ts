import { gql } from '@apollo/client';

import { INBOX_CHANNEL_SHARING_FRAGMENT } from '@/ai-chat/threads/graphql/fragments/inboxChannelSharingFragment';

export const GET_INBOX_CHANNEL_SHARING = gql`
  ${INBOX_CHANNEL_SHARING_FRAGMENT}
  query GetInboxChannelSharing($channelId: UUID!) {
    agentChatChannelSharing(channelId: $channelId) {
      ...InboxChannelSharingFields
    }
  }
`;
