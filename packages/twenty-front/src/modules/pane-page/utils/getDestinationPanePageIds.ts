import { isDefined } from 'twenty-shared/utils';

import { INITIAL_PANE_PAGE_IDS } from '@/pane-page/constants/InitialPanePageIds';
import { type PanePageHistoryEntry } from '@/pane-page/types/PanePageHistoryEntry';
import { type PanePageIds } from '@/pane-page/types/PanePageIds';

export const getDestinationPanePageIds = ({
  currentPanePageHistoryEntry,
  destinationPathname,
  newPanePageId,
}: {
  currentPanePageHistoryEntry:
    | Pick<PanePageHistoryEntry, 'pathname' | 'panePageIds'>
    | undefined;
  destinationPathname: string | undefined;
  newPanePageId: string;
}): PanePageIds => {
  // TODO(bosiraphael): decide each pane's page on its own once split view navigation rules exist
  if (!isDefined(currentPanePageHistoryEntry)) {
    return INITIAL_PANE_PAGE_IDS;
  }

  if (currentPanePageHistoryEntry.pathname === destinationPathname) {
    return currentPanePageHistoryEntry.panePageIds;
  }

  return { first: newPanePageId, second: null };
};
