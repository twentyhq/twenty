import { useCallback } from 'react';
import { type RecordGqlOperationFilter } from 'twenty-shared/types';

import { useUpdateAiChatThreadChannelCopy } from '@/ai-chat/threads/hooks/useUpdateAiChatThreadChannelCopy';
import { AgentChatInboxAction } from '~/generated-metadata/graphql';

export const useSnoozeInboxThreadsInChannel = () => {
  const { updateAiChatThreadChannelCopy } = useUpdateAiChatThreadChannelCopy();

  const snoozeInboxThreadsInChannel = useCallback(
    ({
      threadIds,
      filter,
      snoozedUntil,
    }: {
      threadIds: string[];
      filter?: RecordGqlOperationFilter;
      snoozedUntil: Date;
    }) =>
      updateAiChatThreadChannelCopy({
        threadIds,
        filter,
        change: { action: AgentChatInboxAction.SNOOZE, snoozedUntil },
      }),
    [updateAiChatThreadChannelCopy],
  );

  return { snoozeInboxThreadsInChannel };
};
