import { isNonEmptyString } from '@sniptt/guards';

import { AGENT_CHAT_THREAD_LAST_MESSAGE_TEXT_MAX_LENGTH } from 'src/engine/metadata-modules/ai/ai-chat/constants/agent-chat-thread-last-message-text-max-length.constant';
import { type AgentChatThreadWorkspaceEntity } from 'src/engine/metadata-modules/ai/ai-history/standard-objects/agent-chat-thread.workspace-entity';

export const buildInboxThreadActivityValues = ({
  text,
  senderWorkspaceMemberId = null,
}: {
  text: string | null;
  senderWorkspaceMemberId?: string | null;
}): Pick<
  AgentChatThreadWorkspaceEntity,
  'lastActivityAt' | 'lastMessageText' | 'lastMessageSenderWorkspaceMemberId'
> => {
  const trimmedText = text?.trim();

  return {
    lastActivityAt: new Date().toISOString(),
    lastMessageText: isNonEmptyString(trimmedText)
      ? Array.from(trimmedText)
          .slice(0, AGENT_CHAT_THREAD_LAST_MESSAGE_TEXT_MAX_LENGTH)
          .join('')
      : null,
    lastMessageSenderWorkspaceMemberId: senderWorkspaceMemberId,
  };
};
