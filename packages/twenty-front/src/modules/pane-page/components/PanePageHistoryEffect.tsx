import { useStore } from 'jotai';
import { useEffect } from 'react';
import { type DataRouter } from 'react-router-dom';

import { syncPanePageHistoryWithRouterState } from '@/pane-page/utils/syncPanePageHistoryWithRouterState';

type PanePageHistoryEffectProps = {
  router: DataRouter;
};

export const PanePageHistoryEffect = ({
  router,
}: PanePageHistoryEffectProps) => {
  const store = useStore();

  useEffect(() => {
    syncPanePageHistoryWithRouterState({ store, routerState: router.state });

    return router.subscribe((routerState) =>
      syncPanePageHistoryWithRouterState({ store, routerState }),
    );
  }, [router, store]);

  return null;
};
