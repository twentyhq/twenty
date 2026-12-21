import { type useStore } from 'jotai';
import { flushSync } from 'react-dom';
import { isDefined } from 'twenty-shared/utils';

import { panePageHistoryState } from '@/pane-page/states/panePageHistoryState';
import { pendingPanePageNavigationState } from '@/pane-page/states/pendingPanePageNavigationState';
import { canAnimateSplitView } from '@/pane-page/utils/canAnimateSplitView';
import { getCurrentPanePageHistoryEntry } from '@/pane-page/utils/getCurrentPanePageHistoryEntry';
import { getPaneTransitionType } from '@/pane-page/utils/getPaneTransitionType';
import { slidePaneAcrossFirstPane } from '@/pane-page/utils/slidePaneAcrossFirstPane';

const PROMOTE_SECOND_PANE = 'promote-second-pane';
const EXPAND_SECOND_PANE = 'expand-second-pane';
const DEMOTE_FIRST_PANE = 'demote-first-pane';
const SLIDE_DEMOTED_PANE = 'slide-demoted-pane';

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
    // The outgoing full page is captured under the name of the pane it moves to.
    types:
      paneTransitionType === 'demote'
        ? ['split-view', DEMOTE_FIRST_PANE]
        : ['split-view'],
    update: () => {
      const isNavigationSuperseded =
        store.get(pendingPanePageNavigationState.atom) !== pendingNavigation;

      if (isNavigationSuperseded) {
        return;
      }

      if (paneTransitionType === 'promote') {
        transition.types.add(PROMOTE_SECOND_PANE);
      }

      if (
        paneTransitionType === 'promote' &&
        !isDefined(pendingNavigation?.destinationPanePageIds.second)
      ) {
        transition.types.add(EXPAND_SECOND_PANE);
      }

      if (paneTransitionType === 'demote') {
        transition.types.delete(DEMOTE_FIRST_PANE);
        transition.types.add(SLIDE_DEMOTED_PANE);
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

  if (transition.types.has(PROMOTE_SECOND_PANE)) {
    slidePaneAcrossFirstPane({ startSide: 'after-first-pane' });
  }

  if (transition.types.has(SLIDE_DEMOTED_PANE)) {
    slidePaneAcrossFirstPane({ startSide: 'over-first-pane' });
  }
};
