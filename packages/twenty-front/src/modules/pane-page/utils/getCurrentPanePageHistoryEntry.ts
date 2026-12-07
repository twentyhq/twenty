import { type PanePageHistory } from '@/pane-page/types/PanePageHistory';

export const getCurrentPanePageHistoryEntry = ({
  entries,
  currentEntryIndex,
}: PanePageHistory) => entries.at(currentEntryIndex);
