import { type useStore } from 'jotai';
import { NavigationType, type RouterState } from 'react-router-dom';
import { isDefined } from 'twenty-shared/utils';

import { type WorkspaceRouteObject } from '@/app/routing/types/WorkspaceRouteObject';
import { panePageHistoryState } from '@/pane-page/states/panePageHistoryState';
import { pendingPanePageNavigationState } from '@/pane-page/states/pendingPanePageNavigationState';
import { getCurrentPanePageHistoryEntry } from '@/pane-page/utils/getCurrentPanePageHistoryEntry';
import { navigateWithPaneTransition } from '@/pane-page/utils/navigateWithPaneTransition';
import { syncPanePageHistoryWithRouterState } from '@/pane-page/utils/syncPanePageHistoryWithRouterState';

export const syncPanePageHistoryWithPaneTransition = ({
  store,
  routeObjects,
  canDisplaySplitView,
  routerState,
  previousLocationKey,
}: {
  store: ReturnType<typeof useStore>;
  routeObjects: WorkspaceRouteObject[];
  canDisplaySplitView: boolean;
  routerState: Pick<RouterState, 'location' | 'historyAction'>;
  previousLocationKey: string | undefined;
}) => {
  const { historyAction, location } = routerState;

  const syncHistory = () =>
    syncPanePageHistoryWithRouterState({
      store,
      routeObjects,
      canDisplaySplitView,
      routerState,
      previousLocationKey,
    });

  if (!isDefined(previousLocationKey) || historyAction !== NavigationType.Pop) {
    syncHistory();
    return;
  }

  const panePageHistory = store.get(panePageHistoryState.atom);
  const isDestinationDisplayed =
    getCurrentPanePageHistoryEntry(panePageHistory)?.locationKey ===
    location.key;

  if (isDestinationDisplayed) {
    store.set(pendingPanePageNavigationState.atom, null);
    return;
  }

  const destination = panePageHistory.entries.find(
    (entry) => entry.locationKey === location.key,
  );

  if (!isDefined(destination)) {
    syncHistory();
    return;
  }

  store.set(pendingPanePageNavigationState.atom, {
    destinationPathname: destination.pathname,
    destinationPanePageIds: destination.panePageIds,
    isHistoryNavigation: true,
  });

  void navigateWithPaneTransition({ store, navigate: syncHistory });
};
