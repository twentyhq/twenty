import { NavigationType } from 'react-router-dom';
import { isNonEmptyArray } from 'twenty-shared/utils';

import { type PanePageHistory } from '@/pane-page/types/PanePageHistory';
import { type PanePageHistoryEntry } from '@/pane-page/types/PanePageHistoryEntry';

export const getPanePageHistoryAfterLocationChange = ({
  panePageHistory: { entries, currentEntryIndex },
  historyAction,
  panePageHistoryEntry,
}: {
  panePageHistory: PanePageHistory;
  historyAction: NavigationType;
  panePageHistoryEntry: PanePageHistoryEntry;
}): PanePageHistory => {
  const knownEntryIndex = entries.findIndex(
    ({ locationKey }) => locationKey === panePageHistoryEntry.locationKey,
  );

  if (knownEntryIndex !== -1) {
    return { entries, currentEntryIndex: knownEntryIndex };
  }

  if (historyAction === NavigationType.Pop || !isNonEmptyArray(entries)) {
    return { entries: [panePageHistoryEntry], currentEntryIndex: 0 };
  }

  if (historyAction === NavigationType.Replace) {
    return {
      entries: entries.with(currentEntryIndex, panePageHistoryEntry),
      currentEntryIndex,
    };
  }

  return {
    entries: [...entries.slice(0, currentEntryIndex + 1), panePageHistoryEntry],
    currentEntryIndex: currentEntryIndex + 1,
  };
};
