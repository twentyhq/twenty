import { AppPath } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { type PanePageHistory } from '@/pane-page/types/PanePageHistory';
import { getCurrentPanePageHistoryEntry } from '@/pane-page/utils/getCurrentPanePageHistoryEntry';
import { getPaneLocation } from '@/pane-page/utils/getPaneLocation';
import { getSecondPaneHistoryStartIndex } from '@/pane-page/utils/getSecondPaneHistoryStartIndex';
import { isRecordPromotedFromIndexSplit } from '@/pane-page/utils/isRecordPromotedFromIndexSplit';
import { isMatchingPathname } from '~/utils/isMatchingPathname';

export const getHistoryDeltaToSplitViewOrigin = (
  panePageHistory: PanePageHistory,
) => {
  const currentEntry = getCurrentPanePageHistoryEntry(panePageHistory);

  if (!isDefined(currentEntry?.panePageIds.second)) {
    return null;
  }

  const originEntryIndex = getSecondPaneHistoryStartIndex(panePageHistory) - 1;
  const originEntry = panePageHistory.entries[originEntryIndex];

  if (!isDefined(originEntry)) {
    return null;
  }

  const firstPanePageId = currentEntry.panePageIds.first;
  const firstPaneLocation = getPaneLocation({
    location: currentEntry,
    panePosition: 'first',
  });
  const isOriginalIndexSplit =
    isMatchingPathname(firstPaneLocation.pathname, AppPath.RecordShowPage) &&
    isRecordPromotedFromIndexSplit({
      indexSplitEntry: originEntry,
      firstPanePageId,
    });
  const isOriginalStandalonePage =
    originEntry.panePageIds.first === firstPanePageId &&
    originEntry.pathname === firstPaneLocation.pathname &&
    originEntry.hash === firstPaneLocation.hash &&
    new URLSearchParams(originEntry.search).toString() ===
      new URLSearchParams(firstPaneLocation.search).toString();

  if (!isOriginalIndexSplit && !isOriginalStandalonePage) {
    return null;
  }

  return originEntryIndex - panePageHistory.currentEntryIndex;
};
