import { useStore } from 'jotai';
import { parsePath, useNavigate } from 'react-router-dom';
import { isDefined } from 'twenty-shared/utils';

import { getAiChatPagePath } from '@/ai-chat/utils/getAiChatPagePath';
import { useWorkspaceRouteObjects } from '@/app/routing/components/WorkspaceRouteObjectsProvider';
import { getInboxThreadSplitViewPath } from '@/inbox/utils/getInboxThreadSplitViewPath';
import { isLayoutCustomizationModeEnabledState } from '@/layout-customization/states/isLayoutCustomizationModeEnabledState';
import { focusedPanePositionState } from '@/pane-page/states/focusedPanePositionState';
import { pendingFocusedPanePositionState } from '@/pane-page/states/pendingFocusedPanePositionState';
import { setFocusedPanePosition } from '@/pane-page/utils/setFocusedPanePosition';
import { useSidePanelMenu } from '@/side-panel/hooks/useSidePanelMenu';

export const useOpenInboxThreadInSplitView = () => {
  const store = useStore();
  const navigate = useNavigate();
  const routeObjects = useWorkspaceRouteObjects();
  const { closeSidePanelMenu } = useSidePanelMenu();

  const openInboxThreadInSplitView = (inboxThreadPath: string) => {
    if (store.get(isLayoutCustomizationModeEnabledState.atom)) {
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

    if (parsePath(splitViewPath).pathname === window.location.pathname) {
      setFocusedPanePosition({ store, panePosition: 'second' });

      return true;
    }

    store.set(pendingFocusedPanePositionState.atom, 'second');
    navigate(splitViewPath, {
      surface: 'main',
      state: { isAiChatHandoffSkipped: true },
    });

    return true;
  };

  const openNewInboxThreadInSplitView = () =>
    openInboxThreadInSplitView(
      getAiChatPagePath({ isInbox: true, threadId: null }),
    );

  return { openInboxThreadInSplitView, openNewInboxThreadInSplitView };
};
