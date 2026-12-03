import { type PanePageInstanceIds } from '@/pane-page/types/PanePageInstanceIds';

export type PanePageHistoryEntry = {
  locationKey: string;
  pathname: string;
  panePageInstanceIds: PanePageInstanceIds;
};
