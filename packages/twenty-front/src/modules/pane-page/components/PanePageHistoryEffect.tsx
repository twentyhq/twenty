import { useStore } from 'jotai';
import { useEffect } from 'react';
import {
  type DataRouter,
  type Location,
  type RouterState,
} from 'react-router-dom';

import { type WorkspaceRouteObject } from '@/app/routing/types/WorkspaceRouteObject';
import { useCanDisplaySplitView } from '@/pane-page/hooks/useCanDisplaySplitView';
import { syncPanePageHistoryWithPaneTransition } from '@/pane-page/utils/syncPanePageHistoryWithPaneTransition';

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
    let lastLocation: Location | undefined;

    const handleRouterState = (
      routerState: Pick<RouterState, 'historyAction' | 'location'>,
    ) => {
      if (lastLocation?.key === routerState.location.key) {
        return;
      }

      const previousLocation = lastLocation;
      lastLocation = routerState.location;

      syncPanePageHistoryWithPaneTransition({
        store,
        routeObjects,
        canDisplaySplitView,
        routerState,
        previousLocation,
      });
    };

    handleRouterState(router.state);

    return router.subscribe(handleRouterState);
  }, [router, routeObjects, canDisplaySplitView, store]);

  return null;
};
