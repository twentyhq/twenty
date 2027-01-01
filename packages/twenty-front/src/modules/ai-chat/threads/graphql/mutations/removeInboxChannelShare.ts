import { gql } from '@apollo/client';

import { INBOX_CHANNEL_SHARING_FRAGMENT } from '@/ai-chat/threads/graphql/fragments/inboxChannelSharingFragment';

export const REMOVE_INBOX_CHANNEL_SHARE = gql`
  ${INBOX_CHANNEL_SHARING_FRAGMENT}
  mutation RemoveInboxChannelShare(
    $channelId: UUID!
    $principal: RecordSharePrincipalInput!
  ) {
    removeAgentChatChannelShare(channelId: $channelId, principal: $principal) {
      ...InboxChannelSharingFields
    }
  }
`;
