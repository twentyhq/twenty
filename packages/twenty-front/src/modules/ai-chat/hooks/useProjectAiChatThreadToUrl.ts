import { useStore } from 'jotai';
import { useCallback } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { getCurrentAiChatPageThreadId } from '@/ai-chat/utils/getCurrentAiChatPageThreadId';
import { getAiChatPageRoute } from '@/ai-chat/utils/getAiChatPageRoute';
import { newAiChatThreadIdState } from '@/ai-chat/states/newAiChatThreadIdState';
import { useNavigateApp } from '~/hooks/useNavigateApp';
import { getCurrentHistoryEntryState } from '~/utils/getCurrentHistoryEntryState';
import { isInboxPath } from '~/utils/isInboxPath';
import { isAiModePath } from '~/utils/isAiModePath';

export const useProjectAiChatThreadToUrl = () => {
  const navigateApp = useNavigateApp();
  const store = useStore();

  const projectAiChatThreadToUrl = useCallback(
    (threadId: string) => {
      const pathname = window.location.pathname;

      if (!isAiModePath(pathname)) {
        return;
      }

      const isNewChat = threadId === store.get(newAiChatThreadIdState.atom);
      const aiChatPageRoute = getAiChatPageRoute({
        isInbox: isInboxPath(pathname),
        threadId: isNewChat ? null : threadId,
      });

      navigateApp(
        aiChatPageRoute.appPath,
        { threadId: aiChatPageRoute.threadId },
        undefined,
        {
          replace: isDefined(getCurrentAiChatPageThreadId(store)),
          state: getCurrentHistoryEntryState(),
        },
      );
    },
    [navigateApp, store],
  );

  return { projectAiChatThreadToUrl };
};
