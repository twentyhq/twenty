import { useStore } from 'jotai';
import { useCallback } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { useApplyAiChatThreadUpdate } from '@/ai-chat/threads/hooks/useApplyAiChatThreadUpdate';
import { type AiChatThreadUpdate } from '@/ai-chat/threads/types/AiChatThreadUpdate';
import { inboxRecentThreadIdsState } from '@/inbox/states/inboxRecentThreadIdsState';

export const useAddInboxThread = () => {
  const store = useStore();
  const { applyAiChatThreadUpdate } = useApplyAiChatThreadUpdate();

  const prependInboxThreadToRecentList = useCallback(
    (threadId: string) => {
      const recentThreadIds = store.get(inboxRecentThreadIdsState.atom);

      if (!isDefined(recentThreadIds) || recentThreadIds.includes(threadId)) {
        return;
      }

      store.set(inboxRecentThreadIdsState.atom, [threadId, ...recentThreadIds]);
    },
    [store],
  );

  const addInboxThread = useCallback(
    (thread: AiChatThreadUpdate) => {
      applyAiChatThreadUpdate(thread);
      prependInboxThreadToRecentList(thread.id);
    },
    [applyAiChatThreadUpdate, prependInboxThreadToRecentList],
  );

  return { addInboxThread, prependInboxThreadToRecentList };
};
