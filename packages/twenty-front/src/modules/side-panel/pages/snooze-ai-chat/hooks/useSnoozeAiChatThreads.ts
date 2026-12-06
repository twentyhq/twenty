import { useStore } from 'jotai';

import { useSnoozeInboxThreadsInChannel } from '@/inbox/hooks/useSnoozeInboxThreadsInChannel';
import { useUpdateAiChatThreadInboxState } from '@/ai-chat/threads/hooks/useUpdateAiChatThreadInboxState';
import { DEFAULT_MUTATION_BATCH_SIZE } from '@/object-record/constants/DefaultMutationBatchSize';
import { isSnoozeInboxForChannelComponentState } from '@/side-panel/states/isSnoozeInboxForChannelComponentState';
import { useAtomComponentStateCallbackState } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateCallbackState';
import { AgentChatInboxAction } from '~/generated-metadata/graphql';
import { arrayToChunks } from '~/utils/array/arrayToChunks';

export const useSnoozeAiChatThreads = () => {
  const store = useStore();
  const isSnoozeInboxForChannelState = useAtomComponentStateCallbackState(
    isSnoozeInboxForChannelComponentState,
  );
  const { updateAiChatThreadInboxState } = useUpdateAiChatThreadInboxState();
  const { snoozeInboxThreadsInChannel } = useSnoozeInboxThreadsInChannel();

  const snoozeAiChatThreads = async ({
    threadIds,
    snoozedUntil,
  }: {
    threadIds: string[];
    snoozedUntil: Date;
  }) => {
    const isSnoozeInboxForChannel = store.get(isSnoozeInboxForChannelState);

    for (const threadIdsChunk of arrayToChunks(
      threadIds,
      DEFAULT_MUTATION_BATCH_SIZE,
    )) {
      if (isSnoozeInboxForChannel) {
        await snoozeInboxThreadsInChannel({
          threadIds: threadIdsChunk,
          snoozedUntil,
        });
        continue;
      }

      await updateAiChatThreadInboxState({
        threadIds: threadIdsChunk,
        action: AgentChatInboxAction.SNOOZE,
        snoozedUntil,
      });
    }
  };

  return { snoozeAiChatThreads };
};
