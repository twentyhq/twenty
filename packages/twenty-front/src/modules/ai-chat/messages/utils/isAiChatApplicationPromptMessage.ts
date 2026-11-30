import { type ExtendedUIMessage } from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';

import { AGENT_MESSAGE_ROLE } from '@/ai-chat/messages/constants/AgentMessageRole';

export const isAiChatApplicationPromptMessage = (
  message: Pick<ExtendedUIMessage, 'role' | 'metadata'>,
): boolean =>
  message.role === AGENT_MESSAGE_ROLE.USER &&
  isDefined(message.metadata?.senderApplicationId) &&
  !isDefined(message.metadata?.senderWorkspaceMemberId);
