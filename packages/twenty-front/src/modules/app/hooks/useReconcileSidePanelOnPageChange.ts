import { useStore } from 'jotai';

import { getSidePanelHistoryChangeForNavigation } from '@/side-panel/utils/getSidePanelHistoryChangeForNavigation';
import { useRemovePageFromSidePanelHistory } from '@/side-panel/hooks/useRemovePageFromSidePanelHistory';
import { useCloseSidePanelMenu } from '@/side-panel/hooks/useCloseSidePanelMenu';
import { sidePanelNavigationStackState } from '@/side-panel/states/sidePanelNavigationStackState';

export const useReconcileSidePanelOnPageChange = () => {
  const store = useStore();
  const { removePageFromSidePanelHistory } =
    useRemovePageFromSidePanelHistory();
  const { closeSidePanelMenu } = useCloseSidePanelMenu();

  const reconcileSidePanelOnPageChange = ({
    previousPathname,
    pathname,
  }: {
    previousPathname: string;
    pathname: string;
  }) => {
    const change = getSidePanelHistoryChangeForNavigation({
      previousPathname,
      pathname,
      stack: store.get(sidePanelNavigationStackState.atom),
    });

    if (change.type === 'close') {
      closeSidePanelMenu();
      return;
    }

    for (const pageId of change.removedPageIds) {
      removePageFromSidePanelHistory(pageId);
    }
  };

  return { reconcileSidePanelOnPageChange };
};
