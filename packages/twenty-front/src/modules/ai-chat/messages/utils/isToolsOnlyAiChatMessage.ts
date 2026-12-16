import {
  type ExtendedUIMessage,
  isToolsOnlyInboxMessageParts,
} from 'twenty-shared/ai';

import { INBOX_MESSAGE_ROLE } from '@/ai-chat/messages/constants/InboxMessageRole';

export const isToolsOnlyAiChatMessage = (message: ExtendedUIMessage): boolean =>
  message.role === INBOX_MESSAGE_ROLE.ASSISTANT &&
  isToolsOnlyInboxMessageParts(message.parts);
