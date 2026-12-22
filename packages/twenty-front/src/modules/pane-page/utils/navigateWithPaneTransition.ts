import { type useStore } from 'jotai';
import { flushSync } from 'react-dom';
import { isDefined } from 'twenty-shared/utils';

import { panePageHistoryState } from '@/pane-page/states/panePageHistoryState';
import { pendingPanePageNavigationState } from '@/pane-page/states/pendingPanePageNavigationState';
import { canAnimateSplitView } from '@/pane-page/utils/canAnimateSplitView';
import { getCurrentPanePageHistoryEntry } from '@/pane-page/utils/getCurrentPanePageHistoryEntry';
import { getPaneTransitionType } from '@/pane-page/utils/getPaneTransitionType';
import { slidePromotedPane } from '@/pane-page/utils/slidePromotedPane';

const SPLIT_VIEW = 'split-view';
const PROMOTE_SECOND_PANE = 'promote-second-pane';

export const navigateWithPaneTransition = async ({
  store,
  navigate,
}: {
  store: ReturnType<typeof useStore>;
  navigate: () => void | Promise<void>;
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

  const isRestoringSplitView = paneTransitionType === 'restore';
  const transition = document.startViewTransition({
    types: isRestoringSplitView
      ? [SPLIT_VIEW, PROMOTE_SECOND_PANE]
      : [SPLIT_VIEW],
    update: () => {
      const isNavigationSuperseded =
        store.get(pendingPanePageNavigationState.atom) !== pendingNavigation;

      if (isNavigationSuperseded) {
        return;
      }

      if (paneTransitionType === 'promote') {
        transition.types.add(PROMOTE_SECOND_PANE);
      }

      if (isRestoringSplitView) {
        transition.types.delete(PROMOTE_SECOND_PANE);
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

  if (
    paneTransitionType === 'promote' &&
    transition.types.has(PROMOTE_SECOND_PANE)
  ) {
    slidePromotedPane();
  }
};
