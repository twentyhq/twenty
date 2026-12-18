import { useStore } from 'jotai';
import { useCallback, useContext } from 'react';
import { createPath } from 'react-router-dom';
import { assertIsDefinedOrThrow, isDefined } from 'twenty-shared/utils';

import { useProjectAiChatThreadToUrl } from '@/ai-chat/hooks/useProjectAiChatThreadToUrl';
import { useLoadAiChatThread } from '@/ai-chat/threads/hooks/useLoadAiChatThread';
import { newAiChatThreadIdState } from '@/ai-chat/states/newAiChatThreadIdState';
import { inboxRecentThreadsSelector } from '@/inbox/states/selectors/inboxRecentThreadsSelector';
import { getCurrentAiChatPageThreadId } from '@/ai-chat/utils/getCurrentAiChatPageThreadId';
import { getInboxListPaneLocation } from '@/ai-chat/utils/getInboxListPaneLocation';
import { isWorkspaceSetupChatActiveState } from '@/ai-chat/states/isWorkspaceSetupChatActiveState';
import { AppNavigatorContext } from '@/app/contexts/AppNavigatorContext';

export const useLeaveRemovedInboxThread = () => {
  const store = useStore();
  const appNavigator = useContext(AppNavigatorContext);
  const { projectAiChatThreadToUrl } = useProjectAiChatThreadToUrl();
  const { loadAiChatThread } = useLoadAiChatThread();

  const leaveRemovedInboxThread = useCallback(async () => {
    const currentThreadId = getCurrentAiChatPageThreadId(store);
    const newAiChatThreadId = store.get(newAiChatThreadIdState.atom);
    const threads = store.get(inboxRecentThreadsSelector.atom);

    if (
      !isDefined(currentThreadId) ||
      currentThreadId === newAiChatThreadId ||
      threads.some(({ id }) => id === currentThreadId)
    ) {
      return;
    }

    if (
      (await loadAiChatThread(currentThreadId)) !== null ||
      getCurrentAiChatPageThreadId(store) !== currentThreadId
    ) {
      return;
    }

    store.set(isWorkspaceSetupChatActiveState.atom, false);

    const { pathname, search, hash } = window.location;
    const inboxListPaneLocation = getInboxListPaneLocation({
      pathname,
      search,
      hash,
    });

    if (isDefined(inboxListPaneLocation)) {
      assertIsDefinedOrThrow(appNavigator);
      appNavigator.replace(createPath(inboxListPaneLocation));

      return;
    }

    projectAiChatThreadToUrl(newAiChatThreadId);
  }, [store, appNavigator, projectAiChatThreadToUrl, loadAiChatThread]);

  return { leaveRemovedInboxThread };
};
