import { useStore } from 'jotai';
import { useCallback } from 'react';

import { useNavigateToAiChatRoute } from '@/ai-chat/hooks/useNavigateToAiChatRoute';
import { newAiChatThreadIdState } from '@/ai-chat/states/newAiChatThreadIdState';
import { getCurrentHistoryEntryState } from '~/utils/getCurrentHistoryEntryState';
import { isInboxPath } from '~/utils/isInboxPath';
import { isAiModePath } from '~/utils/isAiModePath';

export const useProjectAiChatThreadToUrl = () => {
  const navigateToAiChatRoute = useNavigateToAiChatRoute();
  const store = useStore();

  const projectAiChatThreadToUrl = useCallback(
    (threadId: string) => {
      const pathname = window.location.pathname;

      if (!isAiModePath(pathname)) {
        return;
      }

      const isNewChat = threadId === store.get(newAiChatThreadIdState.atom);
      navigateToAiChatRoute({
        isInbox: isInboxPath(pathname),
        threadId: isNewChat ? null : threadId,
        options: { replace: true, state: getCurrentHistoryEntryState() },
      });
    },
    [navigateToAiChatRoute, store],
  );

  return { projectAiChatThreadToUrl };
};
