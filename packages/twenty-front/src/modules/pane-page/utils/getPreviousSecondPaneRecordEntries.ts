import { createPath, matchPath } from 'react-router-dom';
import { AppPath } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { type PanePageHistory } from '@/pane-page/types/PanePageHistory';
import { getCurrentPanePageHistoryEntry } from '@/pane-page/utils/getCurrentPanePageHistoryEntry';
import { getPanePathnames } from '@/pane-page/utils/getPanePathnames';
import { getSecondPaneHistoryStartIndex } from '@/pane-page/utils/getSecondPaneHistoryStartIndex';
import { isMatchingPathname } from '~/utils/isMatchingPathname';

type PreviousRecordEntry = {
  recordId: string;
  href: string;
  historyOffsetFromCurrentEntry: number;
};

export const getPreviousSecondPaneRecordEntries = (
  panePageHistory: PanePageHistory,
) => {
  const currentEntry = getCurrentPanePageHistoryEntry(panePageHistory);

  if (!isDefined(currentEntry?.panePageIds.second)) {
    return [];
  }

  const firstPanePathname = getPanePathnames(currentEntry.pathname).first;

  if (
    !isDefined(firstPanePathname) ||
    !isMatchingPathname(firstPanePathname, AppPath.RecordShowPage)
  ) {
    return [];
  }

  const { entries, currentEntryIndex } = panePageHistory;
  const startIndex = getSecondPaneHistoryStartIndex(panePageHistory);
  const previousRecordEntries: PreviousRecordEntry[] = [];

  for (
    let entryIndex = startIndex;
    entryIndex < currentEntryIndex;
    entryIndex++
  ) {
    const entry = entries[entryIndex];
    const isSameSecondPanePage =
      entry.panePageIds.second === entries[entryIndex + 1].panePageIds.second;

    if (isSameSecondPanePage) {
      continue;
    }

    const secondPanePathname = getPanePathnames(entry.pathname).second;

    if (!isDefined(secondPanePathname)) {
      continue;
    }

    const recordId = matchPath(AppPath.RecordShowPage, secondPanePathname)
      ?.params.objectRecordId;

    if (isDefined(recordId)) {
      previousRecordEntries.push({
        recordId,
        href: createPath(entry),
        historyOffsetFromCurrentEntry: entryIndex - currentEntryIndex,
      });
    }
  }

  return previousRecordEntries;
};
