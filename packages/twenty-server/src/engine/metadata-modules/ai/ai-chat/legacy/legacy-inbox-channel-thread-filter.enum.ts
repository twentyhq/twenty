import { registerEnumType } from '@nestjs/graphql';

import { InboxChannelThreadFilter } from 'src/engine/metadata-modules/ai/ai-chat/enums/inbox-channel-thread-filter.enum';

export const LEGACY_INBOX_CHANNEL_THREAD_FILTER = {
  ...InboxChannelThreadFilter,
};

registerEnumType(LEGACY_INBOX_CHANNEL_THREAD_FILTER, {
  name: 'AgentChatChannelThreadFilter',
});
