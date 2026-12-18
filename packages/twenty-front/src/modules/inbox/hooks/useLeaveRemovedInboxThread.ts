import { useStore } from 'jotai';
import { useCallback } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { useNavigateToAiChatRoute } from '@/ai-chat/hooks/useNavigateToAiChatRoute';
import { useLoadAiChatThread } from '@/ai-chat/threads/hooks/useLoadAiChatThread';
import { newAiChatThreadIdState } from '@/ai-chat/states/newAiChatThreadIdState';
import { getCurrentAiChatPageThreadId } from '@/ai-chat/utils/getCurrentAiChatPageThreadId';
import { sortAiChatThreadsByLastActivityDesc } from '@/ai-chat/threads/utils/sortAiChatThreadsByLastActivityDesc';
import { isWorkspaceSetupChatActiveState } from '@/ai-chat/states/isWorkspaceSetupChatActiveState';
import { parseSplitViewPanePathnames } from '@/app/routing/split-view/utils/parseSplitViewPanePathnames';
import { INBOX_RECENT_THREAD_LIST_SOURCE } from '@/inbox/constants/InboxRecentThreadListSource';
import { inboxRecentThreadsSelector } from '@/inbox/states/selectors/inboxRecentThreadsSelector';
import { inboxThreadListThreadsFamilySelector } from '@/inbox/states/selectors/inboxThreadListThreadsFamilySelector';
import { getCurrentHistoryEntryState } from '~/utils/getCurrentHistoryEntryState';
import { isAiChatPath } from '~/utils/isAiChatPath';

export const useLeaveRemovedInboxThread = () => {
  const store = useStore();
  const navigateToAiChatRoute = useNavigateToAiChatRoute();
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
      getCurrentAiChatPageThreadId(store) !== currentThreadId ||
      isDefined(parseSplitViewPanePathnames(window.location.pathname))
    ) {
      return;
    }

    store.set(isWorkspaceSetupChatActiveState.atom, false);

    const nextThreadId =
      sortAiChatThreadsByLastActivityDesc(
        store.get(
          inboxThreadListThreadsFamilySelector.selectorFamily(
            INBOX_RECENT_THREAD_LIST_SOURCE,
          ),
        ),
      )[0]?.id ?? null;

    navigateToAiChatRoute({
      isInbox: !isAiChatPath(window.location.pathname),
      threadId: nextThreadId,
      options: { replace: true, state: getCurrentHistoryEntryState() },
    });
  }, [store, navigateToAiChatRoute, loadAiChatThread]);

  return { leaveRemovedInboxThread };
};
