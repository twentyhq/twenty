import { registerEnumType } from '@nestjs/graphql';

import { InboxChannelThreadStatus } from 'src/engine/metadata-modules/ai/ai-chat/enums/inbox-channel-thread-status.enum';

export const LEGACY_INBOX_CHANNEL_THREAD_STATUS = {
  ...InboxChannelThreadStatus,
};

registerEnumType(LEGACY_INBOX_CHANNEL_THREAD_STATUS, {
  name: 'AgentChatChannelThreadStatus',
});
