import {
  type ExtendedUIMessage,
  isEmptyInboxMessagePart,
} from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';

import { INBOX_MESSAGE_ROLE } from '@/ai-chat/messages/constants/InboxMessageRole';
import { isSilentAiChatMessage } from '@/ai-chat/messages/utils/isSilentAiChatMessage';
import { isStructuredRequestAnswerAiChatMessage } from '@/ai-chat/messages/utils/isStructuredRequestAnswerAiChatMessage';
import { isHiddenReasoningPart } from '@/ai-chat/thinking-steps/utils/isHiddenReasoningPart';

export const isHiddenAiChatMessage = (message: ExtendedUIMessage): boolean =>
  isSilentAiChatMessage(message) ||
  isStructuredRequestAnswerAiChatMessage(message) ||
  (message.role === INBOX_MESSAGE_ROLE.ASSISTANT &&
    isDefined(message.metadata?.finishedAt) &&
    message.parts.every(
      (part) => isEmptyInboxMessagePart(part) || isHiddenReasoningPart(part),
    ));
