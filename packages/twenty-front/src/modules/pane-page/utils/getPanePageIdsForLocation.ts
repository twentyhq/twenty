import { v4 } from 'uuid';

import { type PanePageHistoryEntry } from '@/pane-page/types/PanePageHistoryEntry';
import { type PanePageIds } from '@/pane-page/types/PanePageIds';
import { type PendingPanePageNavigation } from '@/pane-page/types/PendingPanePageNavigation';
import { getDestinationPanePageIds } from '@/pane-page/utils/getDestinationPanePageIds';

export const getPanePageIdsForLocation = ({
  pendingPanePageNavigation,
  currentPanePageHistoryEntry,
  pathname,
}: {
  pendingPanePageNavigation: PendingPanePageNavigation | null;
  currentPanePageHistoryEntry: PanePageHistoryEntry | undefined;
  pathname: string;
}): PanePageIds => {
  if (pendingPanePageNavigation?.destinationPathname === pathname) {
    return pendingPanePageNavigation.destinationPanePageIds;
  }

  return getDestinationPanePageIds({
    currentPanePageHistoryEntry,
    destinationPathname: pathname,
    newPanePageIds: { first: v4(), second: v4() },
  });
};
