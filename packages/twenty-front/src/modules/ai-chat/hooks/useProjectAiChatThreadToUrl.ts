import { useStore } from 'jotai';
import { useCallback, useContext } from 'react';
import { assertIsDefinedOrThrow, isDefined } from 'twenty-shared/utils';

import { newAiChatThreadIdState } from '@/ai-chat/states/newAiChatThreadIdState';
import { getAiChatPageRoute } from '@/ai-chat/utils/getAiChatPageRoute';
import { getCurrentAiChatPageThreadId } from '@/ai-chat/utils/getCurrentAiChatPageThreadId';
import { AppNavigatorContext } from '@/app/contexts/AppNavigatorContext';
import { useWorkspaceRouteObjects } from '@/app/routing/components/WorkspaceRouteObjectsProvider';
import { getInboxLocation } from '@/app/routing/utils/getInboxLocation';
import { useCanDisplaySplitView } from '@/pane-page/hooks/useCanDisplaySplitView';
import { focusedPanePositionState } from '@/pane-page/states/focusedPanePositionState';
import { getCurrentHistoryEntryState } from '~/utils/getCurrentHistoryEntryState';
import { isAiModePath } from '~/utils/isAiModePath';
import { isInboxPath } from '~/utils/isInboxPath';

export const useProjectAiChatThreadToUrl = () => {
  const appNavigator = useContext(AppNavigatorContext);
  const routeObjects = useWorkspaceRouteObjects();
  const canDisplaySplitView = useCanDisplaySplitView();
  const store = useStore();

  const projectAiChatThreadToUrl = useCallback(
    (threadId: string) => {
      const location = window.location;

      if (!isAiModePath(location.pathname)) {
        return;
      }

      assertIsDefinedOrThrow(appNavigator);

      const isNewChat = threadId === store.get(newAiChatThreadIdState.atom);
      const path = getAiChatPageRoute({
        isInbox: isInboxPath(location.pathname),
        threadId: isNewChat ? null : threadId,
        inboxLocation: getInboxLocation({
          location,
          focusedPanePosition: store.get(focusedPanePositionState.atom),
        }),
        routeObjects: canDisplaySplitView ? routeObjects : undefined,
      });

      const navigate = isDefined(getCurrentAiChatPageThreadId(store))
        ? appNavigator.replace
        : appNavigator.push;

      navigate(path, getCurrentHistoryEntryState());
    },
    [appNavigator, canDisplaySplitView, routeObjects, store],
  );

  return { projectAiChatThreadToUrl };
};
