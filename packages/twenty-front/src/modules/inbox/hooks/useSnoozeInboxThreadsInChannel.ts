import { useCallback } from 'react';

import { useUpdateAiChatThreadChannelCopy } from '@/ai-chat/threads/hooks/useUpdateAiChatThreadChannelCopy';
import { AgentChatInboxAction } from '~/generated-metadata/graphql';

export const useSnoozeInboxThreadsInChannel = () => {
  const { updateAiChatThreadChannelCopy } = useUpdateAiChatThreadChannelCopy();

  const snoozeInboxThreadsInChannel = useCallback(
    ({
      threadIds,
      snoozedUntil,
    }: {
      threadIds: string[];
      snoozedUntil: Date;
    }) =>
      updateAiChatThreadChannelCopy({
        threadIds,
        change: { action: AgentChatInboxAction.SNOOZE, snoozedUntil },
      }),
    [updateAiChatThreadChannelCopy],
  );

  return { snoozeInboxThreadsInChannel };
};
