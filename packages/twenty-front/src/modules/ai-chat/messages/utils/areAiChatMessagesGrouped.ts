import { type ExtendedUIMessage, isPausingToolPart } from 'twenty-shared/ai';

import { AGENT_MESSAGE_ROLE } from '@/ai-chat/messages/constants/AgentMessageRole';

type GroupableAiChatMessage = Pick<
  ExtendedUIMessage,
  'role' | 'metadata' | 'parts'
>;

const getSenderKey = ({ metadata }: GroupableAiChatMessage) =>
  [
    metadata?.senderWorkspaceMemberId ?? null,
    metadata?.senderApplicationId ?? null,
    metadata?.agentId ?? null,
    metadata?.isBuiltInAssistant === true,
  ].join('|');

export const areAiChatMessagesGrouped = ({
  previousMessage,
  message,
}: {
  previousMessage: GroupableAiChatMessage;
  message: GroupableAiChatMessage;
}): boolean =>
  previousMessage.role === message.role &&
  getSenderKey(previousMessage) === getSenderKey(message) &&
  (message.role === AGENT_MESSAGE_ROLE.USER ||
    // a grouped assistant message shows inside the previous one, so it must be
    // the rest of a reply that paused for the member
    (message.role === AGENT_MESSAGE_ROLE.ASSISTANT &&
      previousMessage.parts.some(isPausingToolPart)));
