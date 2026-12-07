import { isString } from '@sniptt/guards';
import { type useStore } from 'jotai';
import { parsePath, type To } from 'react-router-dom';
import { v4 } from 'uuid';

import { panePageHistoryState } from '@/pane-page/states/panePageHistoryState';
import { pendingPanePageNavigationState } from '@/pane-page/states/pendingPanePageNavigationState';
import { getCurrentPanePageHistoryEntry } from '@/pane-page/utils/getCurrentPanePageHistoryEntry';
import { getDestinationPanePageIds } from '@/pane-page/utils/getDestinationPanePageIds';
import { getNavigatedPanePageId } from '@/pane-page/utils/getNavigatedPanePageId';

export const setPendingPanePageNavigation = ({
  store,
  to,
}: {
  store: ReturnType<typeof useStore>;
  to: To;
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
  });

  store.set(pendingPanePageNavigationState.atom, {
    destinationPathname,
    destinationPanePageIds,
  });

  return getNavigatedPanePageId({
    currentPanePageIds: currentPanePageHistoryEntry?.panePageIds,
    destinationPanePageIds,
  });
};
