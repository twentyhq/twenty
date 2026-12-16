import { type PanePageHistoryEntry } from '@/pane-page/types/PanePageHistoryEntry';

export type PanePageHistory = {
  entries: PanePageHistoryEntry[];
  currentEntryIndex: number;
};
