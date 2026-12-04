import { type PanePageIds } from '@/pane-page/types/PanePageIds';

export type PanePageHistoryEntry = {
  locationKey: string;
  pathname: string;
  panePageIds: PanePageIds;
};
