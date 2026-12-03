import { isDefined } from 'twenty-shared/utils';

import { INITIAL_PANE_PAGE_INSTANCE_IDS } from '@/pane-page/constants/InitialPanePageInstanceIds';
import { type PanePageHistoryEntry } from '@/pane-page/types/PanePageHistoryEntry';
import { type PanePageInstanceIds } from '@/pane-page/types/PanePageInstanceIds';

export const getDestinationPanePageInstanceIds = ({
  currentPanePageHistoryEntry,
  destinationPathname,
  movedPanePageInstanceId,
  newPanePageInstanceId,
}: {
  currentPanePageHistoryEntry: PanePageHistoryEntry | undefined;
  destinationPathname: string | undefined;
  movedPanePageInstanceId?: string;
  newPanePageInstanceId: string;
}): PanePageInstanceIds => {
  // TODO: decide each pane's page on its own once split view navigation rules
  // exist; every navigation targets the first pane and empties the second for now
  if (isDefined(movedPanePageInstanceId)) {
    return { first: movedPanePageInstanceId, second: null };
  }

  if (!isDefined(currentPanePageHistoryEntry)) {
    return INITIAL_PANE_PAGE_INSTANCE_IDS;
  }

  if (currentPanePageHistoryEntry.pathname === destinationPathname) {
    return currentPanePageHistoryEntry.panePageInstanceIds;
  }

  return { first: newPanePageInstanceId, second: null };
};
