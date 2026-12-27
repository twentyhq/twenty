import { type ExtendedUIMessage, isPausingToolPart } from 'twenty-shared/ai';

import { INBOX_MESSAGE_ROLE } from '@/ai-chat/messages/constants/InboxMessageRole';

type GroupableAiChatMessage = Pick<
  ExtendedUIMessage,
  'role' | 'metadata' | 'parts'
>;

const getSenderKey = ({ metadata }: GroupableAiChatMessage) =>
  [
    metadata?.senderWorkspaceMemberId ?? null,
    metadata?.senderApplicationId ?? null,
    metadata?.agentId ?? null,
    metadata?.isBuiltInAssistant ?? false,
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
  (message.role === INBOX_MESSAGE_ROLE.USER ||
    // a grouped assistant message shows inside the previous one, so it must be
    // the rest of a reply that paused for the member
    (message.role === INBOX_MESSAGE_ROLE.ASSISTANT &&
      previousMessage.parts.some(isPausingToolPart)));
