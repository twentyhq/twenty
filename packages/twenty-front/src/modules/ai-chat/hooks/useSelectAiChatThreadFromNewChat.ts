import { useStore } from 'jotai';
import { useCallback } from 'react';

import { newAiChatThreadIdState } from '@/ai-chat/states/newAiChatThreadIdState';
import { getCurrentAiChatPageThreadId } from '@/ai-chat/utils/getCurrentAiChatPageThreadId';

export const useSelectAiChatThreadFromNewChat = (
  selectThread: (threadId: string) => void,
) => {
  const store = useStore();

  const selectAiChatThreadFromNewChat = useCallback(
    (threadId: string) => {
      const isPageStillOnNewChat =
        getCurrentAiChatPageThreadId(store) ===
        store.get(newAiChatThreadIdState.atom);

      if (isPageStillOnNewChat) {
        selectThread(threadId);
      }
    },
    [store, selectThread],
  );

  return { selectAiChatThreadFromNewChat };
};
