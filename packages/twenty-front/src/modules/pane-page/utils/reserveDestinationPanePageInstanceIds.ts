import { isString } from '@sniptt/guards';
import { type useStore } from 'jotai';
import { parsePath, type To } from 'react-router-dom';
import { v4 } from 'uuid';

import { panePageHistoryState } from '@/pane-page/states/panePageHistoryState';
import { destinationPanePageReservationState } from '@/pane-page/states/destinationPanePageReservationState';
import { getCurrentPanePageHistoryEntry } from '@/pane-page/utils/getCurrentPanePageHistoryEntry';
import { getDestinationPanePageInstanceIds } from '@/pane-page/utils/getDestinationPanePageInstanceIds';

export const reserveDestinationPanePageInstanceIds = ({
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

  const panePageInstanceIds = getDestinationPanePageInstanceIds({
    currentPanePageHistoryEntry,
    destinationPathname,
    movedPanePageInstanceId: panePageInstanceId,
    newPanePageInstanceId: v4(),
  });

  store.set(destinationPanePageReservationState.atom, {
    pathname: destinationPathname,
    panePageInstanceIds,
  });

  // TODO: return the page of the pane being navigated once split view
  // navigation rules exist; every navigation targets the first pane for now
  return panePageInstanceIds.first;
};
