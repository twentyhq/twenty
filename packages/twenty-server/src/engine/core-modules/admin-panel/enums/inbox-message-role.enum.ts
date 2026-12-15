import { registerEnumType } from '@nestjs/graphql';

import { InboxMessageRole } from 'src/engine/metadata-modules/ai/ai-history/enums/inbox-message-role.enum';

registerEnumType(InboxMessageRole, {
  name: 'AgentMessageRole',
  description: 'Role of a message in a chat thread',
});
