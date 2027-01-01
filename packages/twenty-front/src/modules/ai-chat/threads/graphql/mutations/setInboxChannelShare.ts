import { gql } from '@apollo/client';

import { INBOX_CHANNEL_SHARING_FRAGMENT } from '@/ai-chat/threads/graphql/fragments/inboxChannelSharingFragment';

export const SET_INBOX_CHANNEL_SHARE = gql`
  ${INBOX_CHANNEL_SHARING_FRAGMENT}
  mutation SetInboxChannelShare(
    $channelId: UUID!
    $principal: RecordSharePrincipalInput!
  ) {
    setAgentChatChannelShare(channelId: $channelId, principal: $principal) {
      ...InboxChannelSharingFields
    }
  }
`;
