import { useCallback } from 'react';

import { useUpdateAiChatThreadChannelCopy } from '@/ai-chat/threads/hooks/useUpdateAiChatThreadChannelCopy';
import { InboxAction } from '@/ai-chat/threads/types/InboxAction';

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
        change: { action: InboxAction.SNOOZE, snoozedUntil },
      }),
    [updateAiChatThreadChannelCopy],
  );

  return { snoozeInboxThreadsInChannel };
};
