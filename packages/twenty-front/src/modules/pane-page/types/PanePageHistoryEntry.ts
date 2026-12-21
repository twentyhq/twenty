import { type PanePageIds } from '@/pane-page/types/PanePageIds';

export type PanePageHistoryEntry = {
  locationKey: string;
  pathname: string;
  search: string;
  hash: string;
  panePageIds: PanePageIds;
  splitViewOriginListObjectNamePlural?: string;
};
