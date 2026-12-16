import { useState } from 'react';
import { isNonEmptyArray } from 'twenty-shared/utils';

import { useRunInboxThreadAction } from '@/ai-chat/threads/hooks/useRunInboxThreadAction';
import { useUpdateAiChatThreadChannelCopy } from '@/ai-chat/threads/hooks/useUpdateAiChatThreadChannelCopy';
import { useUpdateAiChatThreadInboxState } from '@/ai-chat/threads/hooks/useUpdateAiChatThreadInboxState';
import { useOpenAssignAiChatInSidePanel } from '@/side-panel/hooks/useOpenAssignAiChatInSidePanel';
import { useOpenSnoozeAiChatInSidePanel } from '@/side-panel/hooks/useOpenSnoozeAiChatInSidePanel';
import { AgentChatInboxAction } from '~/generated-metadata/graphql';

export const useExecuteAiChatThreadStatusAction = () => {
  const [isPending, setIsPending] = useState(false);
  const { runInboxThreadAction } = useRunInboxThreadAction();
  const { updateAiChatThreadInboxState } = useUpdateAiChatThreadInboxState();
  const { updateAiChatThreadChannelCopy } = useUpdateAiChatThreadChannelCopy();
  const { openSnoozeAiChatInSidePanel } = useOpenSnoozeAiChatInSidePanel();
  const { openAssignAiChatInSidePanel } = useOpenAssignAiChatInSidePanel();

  const executeAiChatThreadStatusAction = async ({
    threadIds,
    action,
    isInChannel,
  }: {
    threadIds: string[];
    action: AgentChatInboxAction | 'assign';
    isInChannel: boolean;
  }) => {
    if (!isNonEmptyArray(threadIds) || isPending) {
      return;
    }

    if (action === AgentChatInboxAction.SNOOZE) {
      openSnoozeAiChatInSidePanel({ threadIds, isInChannel });
      return;
    }

    if (action === 'assign') {
      openAssignAiChatInSidePanel({ threadIds });
      return;
    }

    setIsPending(true);

    try {
      await runInboxThreadAction({
        selection: { threadIds },
        execute: (input) => {
          if (
            isInChannel &&
            (action === AgentChatInboxAction.ARCHIVE ||
              action === AgentChatInboxAction.MOVE_TO_INBOX)
          ) {
            return updateAiChatThreadChannelCopy({
              ...input,
              change: { action },
            });
          }

          return updateAiChatThreadInboxState({ ...input, action });
        },
      });
    } finally {
      setIsPending(false);
    }
  };

  return { executeAiChatThreadStatusAction, isPending };
};
