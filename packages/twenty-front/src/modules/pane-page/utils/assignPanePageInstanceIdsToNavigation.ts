import { isString } from '@sniptt/guards';
import { type useStore } from 'jotai';
import { parsePath, type To } from 'react-router-dom';
import { v4 } from 'uuid';

import { panePageHistoryState } from '@/pane-page/states/panePageHistoryState';
import { pendingPanePageNavigationState } from '@/pane-page/states/pendingPanePageNavigationState';
import { getCurrentPanePageHistoryEntry } from '@/pane-page/utils/getCurrentPanePageHistoryEntry';
import { getDestinationPanePageInstanceIds } from '@/pane-page/utils/getDestinationPanePageInstanceIds';

export const assignPanePageInstanceIdsToNavigation = ({
  store,
  to,
  panePageInstanceId,
}: {
  store: ReturnType<typeof useStore>;
  to: To;
  panePageInstanceId?: string;
}) => {
  const currentPanePageHistoryEntry = getCurrentPanePageHistoryEntry(
    store.get(panePageHistoryState.atom),
  );

  const destinationPathname =
    (isString(to) ? parsePath(to) : to).pathname ??
    currentPanePageHistoryEntry?.pathname;

  const destinationPanePageInstanceIds = getDestinationPanePageInstanceIds({
    currentPanePageHistoryEntry,
    destinationPathname,
    movedPanePageInstanceId: panePageInstanceId,
    newPanePageInstanceId: v4(),
  });

  store.set(pendingPanePageNavigationState.atom, {
    destinationPathname,
    destinationPanePageInstanceIds,
  });

  // TODO: return the page of the pane being navigated once split view
  // navigation rules exist; every navigation targets the first pane for now
  return destinationPanePageInstanceIds.first;
};
