import { type useStore } from 'jotai';
import { flushSync } from 'react-dom';
import { isDefined } from 'twenty-shared/utils';

import { panePageHistoryState } from '@/pane-page/states/panePageHistoryState';
import { pendingPanePageNavigationState } from '@/pane-page/states/pendingPanePageNavigationState';
import { animatePromotedPaneWithoutResizing } from '@/pane-page/utils/animatePromotedPaneWithoutResizing';
import { canAnimateSplitView } from '@/pane-page/utils/canAnimateSplitView';
import { getCurrentPanePageHistoryEntry } from '@/pane-page/utils/getCurrentPanePageHistoryEntry';
import { getPaneTransitionType } from '@/pane-page/utils/getPaneTransitionType';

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

  const paneTransitionType = getPaneTransitionType({
    currentPanePageIds,
    destinationPanePageIds: pendingNavigation?.destinationPanePageIds,
  });

  if (!isDefined(paneTransitionType) || !canAnimateSplitView(store)) {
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

      if (paneTransitionType === 'promote') {
        transition.types.add('promote-second-pane');
      }

      return flushSync(navigate);
    },
  });

  try {
    await transition.ready;
  } catch {
    await transition.finished;
    return;
  }

  if (paneTransitionType === 'promote') {
    animatePromotedPaneWithoutResizing();
  }
};
