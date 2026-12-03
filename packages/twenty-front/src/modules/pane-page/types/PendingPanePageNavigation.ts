import { type PanePageInstanceIds } from '@/pane-page/types/PanePageInstanceIds';

export type PendingPanePageNavigation = {
  destinationPathname: string | undefined;
  destinationPanePageInstanceIds: PanePageInstanceIds;
};
