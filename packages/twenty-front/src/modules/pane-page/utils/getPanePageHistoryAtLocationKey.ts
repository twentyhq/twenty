import { type PanePageHistory } from '@/pane-page/types/PanePageHistory';

export const getPanePageHistoryAtLocationKey = ({
  panePageHistory,
  locationKey,
}: {
  panePageHistory: PanePageHistory;
  locationKey: string | undefined;
}): PanePageHistory => {
  const entryIndex = panePageHistory.entries.findIndex(
    (entry) => entry.locationKey === locationKey,
  );

  if (entryIndex === -1) {
    return panePageHistory;
  }

  return { ...panePageHistory, currentEntryIndex: entryIndex };
};
