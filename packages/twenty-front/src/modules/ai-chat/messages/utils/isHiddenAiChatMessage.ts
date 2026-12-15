import {
  type ExtendedUIMessage,
  isEmptyAgentChatMessagePart,
} from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';

import { AGENT_MESSAGE_ROLE } from '@/ai-chat/messages/constants/AgentMessageRole';
import { isSilentAiChatMessage } from '@/ai-chat/messages/utils/isSilentAiChatMessage';
import { isStructuredRequestAnswerAiChatMessage } from '@/ai-chat/messages/utils/isStructuredRequestAnswerAiChatMessage';
import { isHiddenReasoningPart } from '@/ai-chat/thinking-steps/utils/isHiddenReasoningPart';

export const isHiddenAiChatMessage = (message: ExtendedUIMessage): boolean =>
  isSilentAiChatMessage(message) ||
  isStructuredRequestAnswerAiChatMessage(message) ||
  (message.role === AGENT_MESSAGE_ROLE.ASSISTANT &&
    isDefined(message.metadata?.finishedAt) &&
    message.parts.every(
      (part) =>
        isEmptyAgentChatMessagePart(part) || isHiddenReasoningPart(part),
    ));
