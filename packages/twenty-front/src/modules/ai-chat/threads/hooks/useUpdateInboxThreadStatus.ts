import { useUpdateAiChatThreadChannelCopy } from '@/ai-chat/threads/hooks/useUpdateAiChatThreadChannelCopy';
import { useUpdateAiChatThreadInboxState } from '@/ai-chat/threads/hooks/useUpdateAiChatThreadInboxState';
import { AgentChatInboxAction } from '~/generated-metadata/graphql';

export const useUpdateInboxThreadStatus = () => {
  const { updateAiChatThreadInboxState } = useUpdateAiChatThreadInboxState();
  const { updateAiChatThreadChannelCopy } = useUpdateAiChatThreadChannelCopy();

  const updateInboxThreadStatus = async ({
    threadIds,
    action,
    isInChannel,
  }: {
    threadIds: string[];
    action: AgentChatInboxAction;
    isInChannel: boolean;
  }) => {
    if (
      isInChannel &&
      (action === AgentChatInboxAction.ARCHIVE ||
        action === AgentChatInboxAction.MOVE_TO_INBOX)
    ) {
      await updateAiChatThreadChannelCopy({ threadIds, change: { action } });

      return;
    }

    await updateAiChatThreadInboxState({ threadIds, action });
  };

  return { updateInboxThreadStatus };
};
