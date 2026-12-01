import { useStore } from 'jotai';
import { useCallback, useContext } from 'react';
import { type NavigateOptions } from 'twenty-shared/types';
import { assertIsDefinedOrThrow, isDefined } from 'twenty-shared/utils';

import { getAiChatPageRoute } from '@/ai-chat/utils/getAiChatPageRoute';
import { newAiChatThreadIdState } from '@/ai-chat/states/newAiChatThreadIdState';
import { inboxRecordRouteObjectNamesSelector } from '@/ai-chat/states/selectors/inboxRecordRouteObjectNamesSelector';
import { getCurrentAiChatPageThreadId } from '@/ai-chat/utils/getCurrentAiChatPageThreadId';
import { getInboxThreadUrlProjection } from '@/ai-chat/utils/getInboxThreadUrlProjection';
import { AppNavigatorContext } from '@/app/contexts/AppNavigatorContext';
import { useNavigateApp } from '~/hooks/useNavigateApp';
import { getCurrentHistoryEntryState } from '~/utils/getCurrentHistoryEntryState';
import { isAiChatPath } from '~/utils/isAiChatPath';

export const useProjectAiChatThreadToUrl = () => {
  const navigateApp = useNavigateApp();
  const appNavigator = useContext(AppNavigatorContext);
  const store = useStore();

  const projectAiChatThreadToUrl = useCallback(
    (threadId: string) => {
      if (getCurrentAiChatPageThreadId(store) === threadId) {
        return;
      }

      const pathname = window.location.pathname;
      const isNewChat = threadId === store.get(newAiChatThreadIdState.atom);
      const inboxThreadUrlProjection = getInboxThreadUrlProjection({
        pathname,
        search: window.location.search,
        threadId,
        isNewChat,
        inboxRecordRouteObjectNames: store.get(
          inboxRecordRouteObjectNamesSelector.atom,
        ),
      });

      if (isDefined(inboxThreadUrlProjection)) {
        assertIsDefinedOrThrow(appNavigator);

        const { inboxThreadPath, shouldReplace } = inboxThreadUrlProjection;
        const mainSurfaceNavigateOptions: NavigateOptions = { surface: 'main' };

        appNavigator[shouldReplace ? 'replace' : 'push'](
          inboxThreadPath,
          getCurrentHistoryEntryState(),
          mainSurfaceNavigateOptions,
        );

        return;
      }

      if (!isAiChatPath(pathname)) {
        return;
      }

      const aiChatPageRoute = getAiChatPageRoute({
        isInbox: false,
        threadId: isNewChat ? null : threadId,
      });

      navigateApp(
        aiChatPageRoute.appPath,
        { threadId: aiChatPageRoute.threadId },
        undefined,
        { replace: true, state: getCurrentHistoryEntryState() },
      );
    },
    [appNavigator, navigateApp, store],
  );

  return { projectAiChatThreadToUrl };
};
