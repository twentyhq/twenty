import { type ExtendedUIMessage } from 'twenty-shared/ai';

import { AGENT_MESSAGE_ROLE } from '@/ai-chat/messages/constants/AgentMessageRole';

export const isStructuredRequestAnswerAiChatMessage = (
  message: ExtendedUIMessage,
): boolean =>
  message.role === AGENT_MESSAGE_ROLE.USER &&
  message.metadata?.isStructuredRequestAnswer === true;
