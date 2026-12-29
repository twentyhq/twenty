import { isDefined } from 'twenty-shared/utils';

import { useUpdateAiChatThreadChannelCopy } from '@/ai-chat/threads/hooks/useUpdateAiChatThreadChannelCopy';
import { useUpdateAiChatThreadInboxState } from '@/ai-chat/threads/hooks/useUpdateAiChatThreadInboxState';
import { getInboxThreadChannelCopyChange } from '@/ai-chat/threads/utils/getInboxThreadChannelCopyChange';
import { type AgentChatInboxAction } from '~/generated-metadata/graphql';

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
    const channelCopyChange = getInboxThreadChannelCopyChange({
      action,
      isInChannel,
    });

    if (isDefined(channelCopyChange)) {
      await updateAiChatThreadChannelCopy({
        threadIds,
        change: channelCopyChange,
      });

      return;
    }

    await updateAiChatThreadInboxState({ threadIds, action });
  };

  return { updateInboxThreadStatus };
};
