import { registerEnumType } from '@nestjs/graphql';

import { InboxMessageRole } from 'src/engine/metadata-modules/ai/ai-history/enums/inbox-message-role.enum';

registerEnumType(InboxMessageRole, {
  name: 'InboxMessageRole',
  description: 'Role of a message in a chat thread',
});

export const LEGACY_INBOX_MESSAGE_ROLE = { ...InboxMessageRole };

registerEnumType(LEGACY_INBOX_MESSAGE_ROLE, {
  name: 'AgentMessageRole',
  description: 'Role of a message in a chat thread',
});
