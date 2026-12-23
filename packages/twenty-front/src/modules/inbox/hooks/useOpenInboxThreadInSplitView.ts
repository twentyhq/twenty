import { useStore } from 'jotai';
import { parsePath, useNavigate } from 'react-router-dom';
import { isDefined } from 'twenty-shared/utils';

import { getAiChatPagePath } from '@/ai-chat/utils/getAiChatPagePath';
import { useWorkspaceRouteObjects } from '@/app/routing/components/WorkspaceRouteObjectsProvider';
import { getInboxThreadSplitViewPath } from '@/inbox/utils/getInboxThreadSplitViewPath';
import { useCanDisplaySplitView } from '@/pane-page/hooks/useCanDisplaySplitView';
import { focusedPanePositionState } from '@/pane-page/states/focusedPanePositionState';
import { useSidePanelMenu } from '@/side-panel/hooks/useSidePanelMenu';

export const useOpenInboxThreadInSplitView = () => {
  const store = useStore();
  const navigate = useNavigate();
  const routeObjects = useWorkspaceRouteObjects();
  const { closeSidePanelMenu } = useSidePanelMenu();
  const canDisplaySplitView = useCanDisplaySplitView();

  const openInboxThreadInSplitView = (inboxThreadPath: string) => {
    if (!canDisplaySplitView) {
      return false;
    }

    const splitViewPath = getInboxThreadSplitViewPath({
      routeObjects,
      location: window.location,
      focusedPanePosition: store.get(focusedPanePositionState.atom),
      inboxThreadPath,
    });

    if (!isDefined(splitViewPath)) {
      return false;
    }

    void closeSidePanelMenu();

    if (parsePath(splitViewPath).pathname !== window.location.pathname) {
      navigate(splitViewPath, {
        surface: 'main',
        state: { isAiChatHandoffSkipped: true },
      });
    }

    return true;
  };

  const openNewInboxThreadInSplitView = () =>
    openInboxThreadInSplitView(
      getAiChatPagePath({ isInbox: true, threadId: null }),
    );

  return { openInboxThreadInSplitView, openNewInboxThreadInSplitView };
};
