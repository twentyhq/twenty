import { type PanePageIds } from '@/pane-page/types/PanePageIds';

export type PendingPanePageNavigation = {
  destinationPathname: string | undefined;
  destinationPanePageIds: PanePageIds;
  isHistoryNavigation?: boolean;
};
