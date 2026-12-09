import { useStore } from 'jotai';
import { useEffect } from 'react';
import { type DataRouter } from 'react-router-dom';

import { type WorkspaceRouteObject } from '@/app/routing/types/WorkspaceRouteObject';
import { useCanDisplaySplitView } from '@/pane-page/hooks/useCanDisplaySplitView';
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
    syncPanePageHistoryWithRouterState({
      store,
      routeObjects,
      canDisplaySplitView,
      routerState: router.state,
    });

    return router.subscribe((routerState) =>
      syncPanePageHistoryWithRouterState({
        store,
        routeObjects,
        canDisplaySplitView,
        routerState,
      }),
    );
  }, [router, routeObjects, canDisplaySplitView, store]);

  return null;
};
