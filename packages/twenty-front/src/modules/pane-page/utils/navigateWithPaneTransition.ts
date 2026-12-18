import { type useStore } from 'jotai';
import { flushSync } from 'react-dom';
import { isDefined } from 'twenty-shared/utils';

import { panePageHistoryState } from '@/pane-page/states/panePageHistoryState';
import { pendingPanePageNavigationState } from '@/pane-page/states/pendingPanePageNavigationState';
import { canAnimateSplitView } from '@/pane-page/utils/canAnimateSplitView';
import { getCurrentPanePageHistoryEntry } from '@/pane-page/utils/getCurrentPanePageHistoryEntry';
import { shouldAnimatePaneNavigation } from '@/pane-page/utils/shouldAnimatePaneNavigation';

export const navigateWithPaneTransition = async ({
  store,
  navigate,
}: {
  store: ReturnType<typeof useStore>;
  navigate: () => Promise<void>;
}) => {
  const pendingNavigation = store.get(pendingPanePageNavigationState.atom);
  const currentPanePageIds = getCurrentPanePageHistoryEntry(
    store.get(panePageHistoryState.atom),
  )?.panePageIds;

  if (
    !isDefined(pendingNavigation) ||
    !shouldAnimatePaneNavigation({
      currentPanePageIds,
      destinationPanePageIds: pendingNavigation.destinationPanePageIds,
    }) ||
    !canAnimateSplitView(store)
  ) {
    return navigate();
  }

  const transition = document.startViewTransition({
    types: ['split-view'],
    update: () => {
      const isNavigationSuperseded =
        store.get(pendingPanePageNavigationState.atom) !== pendingNavigation;

      if (isNavigationSuperseded) {
        return;
      }

      return flushSync(navigate);
    },
  });

  try {
    await transition.ready;
  } catch {
    await transition.finished;
  }
};
