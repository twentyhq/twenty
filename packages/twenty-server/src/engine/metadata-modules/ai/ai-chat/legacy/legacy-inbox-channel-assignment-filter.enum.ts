import { registerEnumType } from '@nestjs/graphql';

import { InboxChannelAssignmentFilter } from 'src/engine/metadata-modules/ai/ai-chat/enums/inbox-channel-assignment-filter.enum';

export const LEGACY_INBOX_CHANNEL_ASSIGNMENT_FILTER = {
  ...InboxChannelAssignmentFilter,
};

registerEnumType(LEGACY_INBOX_CHANNEL_ASSIGNMENT_FILTER, {
  name: 'AgentChatChannelAssignmentFilter',
});
