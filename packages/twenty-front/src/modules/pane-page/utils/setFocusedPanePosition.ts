import { type useStore } from 'jotai';
import { isDefined } from 'twenty-shared/utils';

import { focusedPanePositionState } from '@/pane-page/states/focusedPanePositionState';
import { panePageHistoryState } from '@/pane-page/states/panePageHistoryState';
import { type PanePosition } from '@/pane-page/types/PanePosition';
import { getCurrentPanePageHistoryEntry } from '@/pane-page/utils/getCurrentPanePageHistoryEntry';
import { setPanePagePointers } from '@/pane-page/utils/setPanePagePointers';

export const setFocusedPanePosition = ({
  store,
  panePosition,
}: {
  store: ReturnType<typeof useStore>;
  panePosition: PanePosition;
}) => {
  if (store.get(focusedPanePositionState.atom) === panePosition) {
    return;
  }

  store.set(focusedPanePositionState.atom, panePosition);

  const currentPanePageHistoryEntry = getCurrentPanePageHistoryEntry(
    store.get(panePageHistoryState.atom),
  );

  if (!isDefined(currentPanePageHistoryEntry)) {
    return;
  }

  setPanePagePointers({
    store,
    panePageIds: currentPanePageHistoryEntry.panePageIds,
  });
};
