import { useState } from 'react';
import { isNonEmptyArray } from 'twenty-shared/utils';

import { useUpdateAiChatThreadChannelCopy } from '@/ai-chat/threads/hooks/useUpdateAiChatThreadChannelCopy';
import { useUpdateAiChatThreadInboxState } from '@/ai-chat/threads/hooks/useUpdateAiChatThreadInboxState';
import { DEFAULT_MUTATION_BATCH_SIZE } from '@/object-record/constants/DefaultMutationBatchSize';
import { useOpenAssignAiChatInSidePanel } from '@/side-panel/hooks/useOpenAssignAiChatInSidePanel';
import { useOpenSnoozeAiChatInSidePanel } from '@/side-panel/hooks/useOpenSnoozeAiChatInSidePanel';
import { InboxAction } from '@/ai-chat/threads/types/InboxAction';
import { arrayToChunks } from '~/utils/array/arrayToChunks';

export const useExecuteAiChatThreadStatusAction = () => {
  const [isPending, setIsPending] = useState(false);
  const { updateAiChatThreadInboxState } = useUpdateAiChatThreadInboxState();
  const { updateAiChatThreadChannelCopy } = useUpdateAiChatThreadChannelCopy();
  const { openSnoozeAiChatInSidePanel } = useOpenSnoozeAiChatInSidePanel();
  const { openAssignAiChatInSidePanel } = useOpenAssignAiChatInSidePanel();

  const updateInboxState = async ({
    threadIds,
    action,
    isInChannel,
  }: {
    threadIds: string[];
    action: InboxAction;
    isInChannel: boolean;
  }) => {
    if (
      isInChannel &&
      (action === InboxAction.ARCHIVE || action === InboxAction.MOVE_TO_INBOX)
    ) {
      await updateAiChatThreadChannelCopy({ threadIds, change: { action } });

      return;
    }

    await updateAiChatThreadInboxState({ threadIds, action });
  };

  const executeAiChatThreadStatusAction = async ({
    threadIds,
    action,
    isInChannel,
  }: {
    threadIds: string[];
    action: InboxAction | 'assign';
    isInChannel: boolean;
  }) => {
    if (!isNonEmptyArray(threadIds) || isPending) {
      return;
    }

    if (action === InboxAction.SNOOZE) {
      openSnoozeAiChatInSidePanel({ threadIds, isInChannel });
      return;
    }

    if (action === 'assign') {
      openAssignAiChatInSidePanel({ threadIds });
      return;
    }

    setIsPending(true);

    try {
      for (const threadIdsChunk of arrayToChunks(
        threadIds,
        DEFAULT_MUTATION_BATCH_SIZE,
      )) {
        await updateInboxState({
          threadIds: threadIdsChunk,
          action,
          isInChannel,
        });
      }
    } finally {
      setIsPending(false);
    }
  };

  return { executeAiChatThreadStatusAction, isPending };
};
