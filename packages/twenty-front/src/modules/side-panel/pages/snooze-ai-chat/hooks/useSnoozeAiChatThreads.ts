import { useStore } from 'jotai';

import { INBOX_THREAD_MUTATION_CHUNK_SIZE } from '@/ai-chat/threads/constants/InboxThreadMutationChunkSize';
import { useSnoozeInboxThreadsInChannel } from '@/inbox/hooks/useSnoozeInboxThreadsInChannel';
import { useUpdateAiChatThreadInboxState } from '@/ai-chat/threads/hooks/useUpdateAiChatThreadInboxState';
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
      INBOX_THREAD_MUTATION_CHUNK_SIZE,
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
