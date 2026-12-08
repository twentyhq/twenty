import { useStore } from 'jotai';
import { useEffect } from 'react';
import { type DataRouter } from 'react-router-dom';

import { type WorkspaceRouteObject } from '@/app/routing/types/WorkspaceRouteObject';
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

  useEffect(() => {
    syncPanePageHistoryWithRouterState({
      store,
      routeObjects,
      routerState: router.state,
    });

    return router.subscribe((routerState) =>
      syncPanePageHistoryWithRouterState({ store, routeObjects, routerState }),
    );
  }, [router, routeObjects, store]);

  return null;
};
