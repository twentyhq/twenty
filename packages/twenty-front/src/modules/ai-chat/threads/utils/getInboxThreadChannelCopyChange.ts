import { type AiChatThreadChannelCopyChange } from '@/ai-chat/threads/types/AiChatThreadChannelCopyChange';
import { AgentChatInboxAction } from '~/generated-metadata/graphql';

export const getInboxThreadChannelCopyChange = ({
  action,
  isInChannel,
}: {
  action: AgentChatInboxAction;
  isInChannel: boolean;
}): AiChatThreadChannelCopyChange | null => {
  if (
    isInChannel &&
    (action === AgentChatInboxAction.ARCHIVE ||
      action === AgentChatInboxAction.MOVE_TO_INBOX)
  ) {
    return { action };
  }

  return null;
};
