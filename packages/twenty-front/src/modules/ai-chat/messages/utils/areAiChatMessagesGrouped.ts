import { type ExtendedUIMessage } from 'twenty-shared/ai';

import { AGENT_MESSAGE_ROLE } from '@/ai-chat/messages/constants/AgentMessageRole';

type GroupableAiChatMessage = Pick<ExtendedUIMessage, 'role' | 'metadata'>;

const getSenderKey = ({ metadata }: GroupableAiChatMessage) =>
  [
    metadata?.senderWorkspaceMemberId ?? null,
    metadata?.senderApplicationId ?? null,
    metadata?.agentId ?? null,
  ].join('|');

export const areAiChatMessagesGrouped = ({
  previousMessage,
  message,
}: {
  previousMessage: GroupableAiChatMessage;
  message: GroupableAiChatMessage;
}): boolean =>
  previousMessage.role === message.role &&
  (message.role === AGENT_MESSAGE_ROLE.USER ||
    message.role === AGENT_MESSAGE_ROLE.ASSISTANT) &&
  getSenderKey(previousMessage) === getSenderKey(message);
