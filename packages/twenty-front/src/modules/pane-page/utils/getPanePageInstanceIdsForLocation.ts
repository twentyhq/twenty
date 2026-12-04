import { v4 } from 'uuid';

import { type PanePageHistoryEntry } from '@/pane-page/types/PanePageHistoryEntry';
import { type PanePageInstanceIds } from '@/pane-page/types/PanePageInstanceIds';
import { type PendingPanePageNavigation } from '@/pane-page/types/PendingPanePageNavigation';
import { getDestinationPanePageInstanceIds } from '@/pane-page/utils/getDestinationPanePageInstanceIds';

export const getPanePageInstanceIdsForLocation = ({
  pendingPanePageNavigation,
  currentPanePageHistoryEntry,
  pathname,
}: {
  pendingPanePageNavigation: PendingPanePageNavigation | null;
  currentPanePageHistoryEntry: PanePageHistoryEntry | undefined;
  pathname: string;
}): PanePageInstanceIds => {
  if (pendingPanePageNavigation?.destinationPathname === pathname) {
    return pendingPanePageNavigation.destinationPanePageInstanceIds;
  }

  return getDestinationPanePageInstanceIds({
    currentPanePageHistoryEntry,
    destinationPathname: pathname,
    newPanePageInstanceId: v4(),
  });
};
