import { isString } from '@sniptt/guards';
import { type useStore } from 'jotai';
import { parsePath, type To } from 'react-router-dom';
import { v4 } from 'uuid';

import { type PanePosition } from '@/pane-page/types/PanePosition';
import { panePageHistoryState } from '@/pane-page/states/panePageHistoryState';
import { pendingPanePageNavigationState } from '@/pane-page/states/pendingPanePageNavigationState';
import { getCurrentPanePageHistoryEntry } from '@/pane-page/utils/getCurrentPanePageHistoryEntry';
import { getDestinationPanePageIds } from '@/pane-page/utils/getDestinationPanePageIds';

export const setPendingPanePageNavigation = ({
  store,
  to,
  destinationPanePosition = 'first',
  isSecondPanePageMovedToFirst = false,
}: {
  store: ReturnType<typeof useStore>;
  to: To;
  destinationPanePosition?: PanePosition;
  isSecondPanePageMovedToFirst?: boolean;
}) => {
  const currentPanePageHistoryEntry = getCurrentPanePageHistoryEntry(
    store.get(panePageHistoryState.atom),
  );

  const destinationPathname =
    (isString(to) ? parsePath(to) : to).pathname ??
    currentPanePageHistoryEntry?.pathname;

  const destinationPanePageIds = getDestinationPanePageIds({
    currentPanePageHistoryEntry,
    destinationPathname,
    newPanePageIds: { first: v4(), second: v4() },
    isSecondPanePageMovedToFirst,
  });

  store.set(pendingPanePageNavigationState.atom, {
    destinationPathname,
    destinationPanePageIds,
  });

  return (
    destinationPanePageIds[destinationPanePosition] ??
    destinationPanePageIds.first
  );
};
