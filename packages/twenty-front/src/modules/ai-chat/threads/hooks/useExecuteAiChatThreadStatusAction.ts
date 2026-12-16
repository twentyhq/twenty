import { useState } from 'react';
import { isNonEmptyArray } from 'twenty-shared/utils';

import { useRunInboxThreadAction } from '@/ai-chat/threads/hooks/useRunInboxThreadAction';
import { useUpdateAiChatThreadChannelCopy } from '@/ai-chat/threads/hooks/useUpdateAiChatThreadChannelCopy';
import { useUpdateAiChatThreadInboxState } from '@/ai-chat/threads/hooks/useUpdateAiChatThreadInboxState';
import { type InboxThreadSelection } from '@/ai-chat/threads/types/InboxThreadSelection';
import { useOpenAssignAiChatInSidePanel } from '@/side-panel/hooks/useOpenAssignAiChatInSidePanel';
import { useOpenSnoozeAiChatInSidePanel } from '@/side-panel/hooks/useOpenSnoozeAiChatInSidePanel';
import {
  AgentChatInboxAction,
  AgentChatInboxActionTarget,
} from '~/generated-metadata/graphql';

export const useExecuteAiChatThreadStatusAction = () => {
  const [isPending, setIsPending] = useState(false);
  const { runInboxThreadAction } = useRunInboxThreadAction();
  const { updateAiChatThreadInboxState } = useUpdateAiChatThreadInboxState();
  const { updateAiChatThreadChannelCopy } = useUpdateAiChatThreadChannelCopy();
  const { openSnoozeAiChatInSidePanel } = useOpenSnoozeAiChatInSidePanel();
  const { openAssignAiChatInSidePanel } = useOpenAssignAiChatInSidePanel();

  const executeAiChatThreadStatusAction = async ({
    action,
    selection,
    target,
  }: {
    action: AgentChatInboxAction | 'assign';
    selection: InboxThreadSelection;
    target: AgentChatInboxActionTarget;
  }) => {
    if (
      isPending ||
      ('threadIds' in selection && !isNonEmptyArray(selection.threadIds))
    ) {
      return;
    }

    if (action === AgentChatInboxAction.SNOOZE) {
      openSnoozeAiChatInSidePanel({ selection, target });
      return;
    }

    if (action === 'assign') {
      openAssignAiChatInSidePanel({ selection });
      return;
    }

    setIsPending(true);

    try {
      await runInboxThreadAction({
        selection,
        execute: (input) => {
          if (
            target === AgentChatInboxActionTarget.CHANNEL &&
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
