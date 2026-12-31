import { type useStore } from 'jotai';
import { flushSync } from 'react-dom';
import { isDefined } from 'twenty-shared/utils';

import { panePageHistoryState } from '@/pane-page/states/panePageHistoryState';
import { paneWidthFamilyState } from '@/pane-page/states/paneWidthFamilyState';
import { pendingPanePageNavigationState } from '@/pane-page/states/pendingPanePageNavigationState';
import { canAnimateSplitView } from '@/pane-page/utils/canAnimateSplitView';
import { getCurrentPanePageHistoryEntry } from '@/pane-page/utils/getCurrentPanePageHistoryEntry';
import { getPaneTransitionType } from '@/pane-page/utils/getPaneTransitionType';

const SPLIT_VIEW = 'split-view';
const PROMOTE_SECOND_PANE = 'promote-second-pane';
const KEEP_OLD_PANE = 'keep-old-pane';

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

  const isRestoringSplitView = paneTransitionType === 'restore';

  const shouldKeepOldPaneSnapshot = () => {
    if (!isDefined(currentPanePageIds?.second)) {
      return true;
    }

    if (!isDefined(pendingNavigation?.destinationPanePageIds.second)) {
      return false;
    }

    const firstWidth = store.get(paneWidthFamilyState.atomFamily('first')) ?? 0;
    const secondWidth =
      store.get(paneWidthFamilyState.atomFamily('second')) ?? 0;

    return isRestoringSplitView
      ? firstWidth > secondWidth
      : secondWidth >= firstWidth;
  };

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

      if (shouldKeepOldPaneSnapshot()) {
        transition.types.add(KEEP_OLD_PANE);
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
  }
};
