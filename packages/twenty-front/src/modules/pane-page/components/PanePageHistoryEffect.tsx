import { useStore } from 'jotai';
import { useEffect } from 'react';
import { type DataRouter, type RouterState } from 'react-router-dom';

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
    let lastLocationKey: string | undefined;

    const handleRouterState = (
      routerState: Pick<RouterState, 'historyAction' | 'location'>,
    ) => {
      if (lastLocationKey === routerState.location.key) {
        return;
      }

      const previousLocationKey = lastLocationKey;
      lastLocationKey = routerState.location.key;

      syncPanePageHistoryWithPaneTransition({
        store,
        routeObjects,
        canDisplaySplitView,
        routerState,
        previousLocationKey,
      });
    };

    handleRouterState(router.state);

    return router.subscribe(handleRouterState);
  }, [router, routeObjects, canDisplaySplitView, store]);

  return null;
};
