import { registerEnumType } from '@nestjs/graphql';

import { InboxAction } from 'src/engine/metadata-modules/ai/ai-chat/enums/inbox-action.enum';

export const LEGACY_INBOX_ACTION = { ...InboxAction };

registerEnumType(LEGACY_INBOX_ACTION, { name: 'AgentChatInboxAction' });
