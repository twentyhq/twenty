import {
  type ExtendedUIMessage,
  isSilentInboxMessageParts,
} from 'twenty-shared/ai';

import { INBOX_MESSAGE_ROLE } from '@/ai-chat/messages/constants/InboxMessageRole';

export const isSilentAiChatMessage = (message: ExtendedUIMessage): boolean =>
  message.role === INBOX_MESSAGE_ROLE.ASSISTANT &&
  isSilentInboxMessageParts(message.parts);
