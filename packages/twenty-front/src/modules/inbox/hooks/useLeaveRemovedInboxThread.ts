import { useStore } from 'jotai';
import { useCallback } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { useNavigateToAiChatRoute } from '@/ai-chat/hooks/useNavigateToAiChatRoute';
import { useLoadAiChatThread } from '@/ai-chat/threads/hooks/useLoadAiChatThread';
import { newAiChatThreadIdState } from '@/ai-chat/states/newAiChatThreadIdState';
import { getCurrentAiChatPageThreadId } from '@/ai-chat/utils/getCurrentAiChatPageThreadId';
import { isWorkspaceSetupChatActiveState } from '@/ai-chat/states/isWorkspaceSetupChatActiveState';
import { parseSplitViewPanePathnames } from '@/app/routing/split-view/utils/parseSplitViewPanePathnames';
import { type InboxThreadListItemData } from '@/inbox/types/InboxThreadListItemData';
import { getCurrentHistoryEntryState } from '~/utils/getCurrentHistoryEntryState';
import { isAiChatPath } from '~/utils/isAiChatPath';

export const useLeaveRemovedInboxThread = () => {
  const store = useStore();
  const navigateToAiChatRoute = useNavigateToAiChatRoute();
  const { loadAiChatThread } = useLoadAiChatThread();

  const leaveRemovedInboxThread = useCallback(
    async (recentThreads: InboxThreadListItemData[]) => {
      const currentThreadId = getCurrentAiChatPageThreadId(store);
      const newAiChatThreadId = store.get(newAiChatThreadIdState.atom);

      if (
        !isDefined(currentThreadId) ||
        currentThreadId === newAiChatThreadId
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

      // The list was rendered before the removal, so it can still hold removed threads
      let nextThreadId: string | null = null;

      for (const { id } of recentThreads) {
        if (id !== currentThreadId && (await loadAiChatThread(id)) !== null) {
          nextThreadId = id;
          break;
        }
      }

      if (getCurrentAiChatPageThreadId(store) !== currentThreadId) {
        return;
      }

      navigateToAiChatRoute({
        isInbox: !isAiChatPath(window.location.pathname),
        threadId: nextThreadId,
        options: { replace: true, state: getCurrentHistoryEntryState() },
      });
    },
    [store, navigateToAiChatRoute, loadAiChatThread],
  );

  return { leaveRemovedInboxThread };
};
