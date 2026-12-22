import { useStore } from 'jotai';
import { useEffect } from 'react';
import {
  type DataRouter,
  type Location,
  NavigationType,
  type RouterState,
} from 'react-router-dom';
import { isDefined } from 'twenty-shared/utils';

import { type WorkspaceRouteObject } from '@/app/routing/types/WorkspaceRouteObject';
import { useCanDisplaySplitView } from '@/pane-page/hooks/useCanDisplaySplitView';
import { panePageHistoryState } from '@/pane-page/states/panePageHistoryState';
import { pendingPanePageNavigationState } from '@/pane-page/states/pendingPanePageNavigationState';
import { navigateWithPaneTransition } from '@/pane-page/utils/navigateWithPaneTransition';
import { syncPanePageHistoryWithRouterState } from '@/pane-page/utils/syncPanePageHistoryWithRouterState';

type PanePageHistoryEffectProps = {
  router: DataRouter;
  routeObjects: WorkspaceRouteObject[];
};

export const PanePageHistoryEffect = ({
  router,
  routeObjects,
}: PanePageHistoryEffectProps) => {
  const store = useStore();
  const canDisplaySplitView = useCanDisplaySplitView();

  useEffect(() => {
    let previousLocation: Location | undefined;

    const handleRouterState = (
      routerState: Pick<RouterState, 'historyAction' | 'location'>,
    ) => {
      const { historyAction, location } = routerState;
      const previousLocationKey = previousLocation?.key;

      if (previousLocationKey === location.key) {
        return;
      }

      const syncHistory = () =>
        syncPanePageHistoryWithRouterState({
          store,
          routeObjects,
          canDisplaySplitView,
          routerState,
          previousLocationKey,
        });

      const outgoingLocation =
        store.get(pendingPanePageNavigationState.atom)?.outgoingLocation ??
        previousLocation;
      previousLocation = location;

      if (
        !isDefined(outgoingLocation) ||
        historyAction !== NavigationType.Pop
      ) {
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

    handleRouterState(router.state);

    return router.subscribe(handleRouterState);
  }, [router, routeObjects, canDisplaySplitView, store]);

  return null;
};
