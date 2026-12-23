import { type useStore } from 'jotai';
import { type NavigateFunction } from 'react-router-dom';
import { isDefined } from 'twenty-shared/utils';

import { panePageHistoryState } from '@/pane-page/states/panePageHistoryState';
import { pendingPanePageNavigationState } from '@/pane-page/states/pendingPanePageNavigationState';
import { navigateWithPaneTransition } from '@/pane-page/utils/navigateWithPaneTransition';

export const navigateHistoryWithPaneTransition = ({
  store,
  navigate,
  historySteps,
}: {
  store: ReturnType<typeof useStore>;
  navigate: NavigateFunction;
  historySteps: number;
}) => {
  const { entries, currentEntryIndex } = store.get(panePageHistoryState.atom);
  const destinationEntry = entries[currentEntryIndex + historySteps];

  if (!isDefined(destinationEntry)) {
    return navigate(historySteps);
  }

  store.set(pendingPanePageNavigationState.atom, {
    destinationPathname: destinationEntry.pathname,
    destinationPanePageIds: destinationEntry.panePageIds,
  });

  return navigateWithPaneTransition({
    store,
    navigate: () =>
      new Promise<void>((resolve) => {
        const unsubscribe = store.sub(panePageHistoryState.atom, () => {
          unsubscribe();
          resolve();
        });

        void navigate(historySteps);
      }),
  });
};
