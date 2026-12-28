import { useStore } from 'jotai';
import { useCallback, useContext } from 'react';

import { useSelectAiChatThread } from '@/ai-chat/hooks/useSelectAiChatThread';
import { newAiChatThreadIdState } from '@/ai-chat/states/newAiChatThreadIdState';
import { getAiChatPageThreadId } from '@/ai-chat/utils/getAiChatPageThreadId';
import { getAiChatPanePathname } from '@/ai-chat/utils/getAiChatPanePathname';
import { PaneContext } from '@/pane-page/contexts/PaneContext';

export const useSelectAiChatThreadFromNewChat = () => {
  const store = useStore();
  const pane = useContext(PaneContext);
  const { selectAiChatThread } = useSelectAiChatThread();

  const selectAiChatThreadFromNewChat = useCallback(
    (threadId: string) => {
      const newAiChatThreadId = store.get(newAiChatThreadIdState.atom);
      const isPaneStillOnNewChat =
        getAiChatPageThreadId({
          pathname: getAiChatPanePathname(pane),
          newAiChatThreadId,
        }) === newAiChatThreadId;

      if (isPaneStillOnNewChat) {
        selectAiChatThread(threadId);
      }
    },
    [store, pane, selectAiChatThread],
  );

  return { selectAiChatThreadFromNewChat };
};
