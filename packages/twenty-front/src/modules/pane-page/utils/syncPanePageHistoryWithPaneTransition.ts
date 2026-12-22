import { type useStore } from 'jotai';
import {
  type Location,
  NavigationType,
  type RouterState,
} from 'react-router-dom';
import { isDefined } from 'twenty-shared/utils';

import { type WorkspaceRouteObject } from '@/app/routing/types/WorkspaceRouteObject';
import { panePageHistoryState } from '@/pane-page/states/panePageHistoryState';
import { pendingPanePageNavigationState } from '@/pane-page/states/pendingPanePageNavigationState';
import { navigateWithPaneTransition } from '@/pane-page/utils/navigateWithPaneTransition';
import { syncPanePageHistoryWithRouterState } from '@/pane-page/utils/syncPanePageHistoryWithRouterState';

export const syncPanePageHistoryWithPaneTransition = ({
  store,
  routeObjects,
  canDisplaySplitView,
  routerState,
  previousLocation,
}: {
  store: ReturnType<typeof useStore>;
  routeObjects: WorkspaceRouteObject[];
  canDisplaySplitView: boolean;
  routerState: Pick<RouterState, 'location' | 'historyAction'>;
  previousLocation: Location | undefined;
}) => {
  const { historyAction, location } = routerState;

  const syncHistory = () =>
    syncPanePageHistoryWithRouterState({
      store,
      routeObjects,
      canDisplaySplitView,
      routerState,
      previousLocationKey: previousLocation?.key,
    });

  const outgoingLocation =
    store.get(pendingPanePageNavigationState.atom)?.outgoingLocation ??
    previousLocation;

  if (!isDefined(outgoingLocation) || historyAction !== NavigationType.Pop) {
    syncHistory();
    return;
  }

  if (outgoingLocation.key === location.key) {
    store.set(pendingPanePageNavigationState.atom, null);
    return;
  }

  const destination = store
    .get(panePageHistoryState.atom)
    .entries.find((entry) => entry.locationKey === location.key);

  if (!isDefined(destination)) {
    syncHistory();
    return;
  }

  store.set(pendingPanePageNavigationState.atom, {
    destinationPathname: destination.pathname,
    destinationPanePageIds: destination.panePageIds,
    outgoingLocation,
  });

  void navigateWithPaneTransition({ store, navigate: syncHistory });
};
