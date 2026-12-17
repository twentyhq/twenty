import { type ExtendedUIMessage } from 'twenty-shared/ai';

import { INBOX_MESSAGE_ROLE } from '@/ai-chat/messages/constants/InboxMessageRole';

export const isStructuredRequestAnswerAiChatMessage = (
  message: ExtendedUIMessage,
): boolean =>
  message.role === INBOX_MESSAGE_ROLE.USER &&
  (message.metadata?.isStructuredRequestAnswer ?? false);
