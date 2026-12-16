import { useStore } from 'jotai';

import { useRunInboxThreadAction } from '@/ai-chat/threads/hooks/useRunInboxThreadAction';
import { useUpdateAiChatThreadInboxState } from '@/ai-chat/threads/hooks/useUpdateAiChatThreadInboxState';
import { useSnoozeInboxThreadsInChannel } from '@/inbox/hooks/useSnoozeInboxThreadsInChannel';
import { inboxSnoozeTargetComponentState } from '@/side-panel/states/inboxSnoozeTargetComponentState';
import { inboxThreadSelectionComponentState } from '@/side-panel/states/inboxThreadSelectionComponentState';
import { useAtomComponentStateCallbackState } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateCallbackState';
import {
  AgentChatInboxAction,
  AgentChatInboxActionTarget,
} from '~/generated-metadata/graphql';

export const useSnoozeAiChatThreads = () => {
  const store = useStore();
  const inboxThreadSelectionState = useAtomComponentStateCallbackState(
    inboxThreadSelectionComponentState,
  );
  const inboxSnoozeTargetState = useAtomComponentStateCallbackState(
    inboxSnoozeTargetComponentState,
  );
  const { runInboxThreadAction } = useRunInboxThreadAction();
  const { updateAiChatThreadInboxState } = useUpdateAiChatThreadInboxState();
  const { snoozeInboxThreadsInChannel } = useSnoozeInboxThreadsInChannel();

  const snoozeAiChatThreads = ({ snoozedUntil }: { snoozedUntil: Date }) => {
    const target = store.get(inboxSnoozeTargetState);

    return runInboxThreadAction({
      selection: store.get(inboxThreadSelectionState),
      execute: (input) => {
        if (target === AgentChatInboxActionTarget.CHANNEL) {
          return snoozeInboxThreadsInChannel({ ...input, snoozedUntil });
        }

        return updateAiChatThreadInboxState({
          ...input,
          action: AgentChatInboxAction.SNOOZE,
          snoozedUntil,
        });
      },
    });
  };

  return { snoozeAiChatThreads };
};
