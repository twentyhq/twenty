import { type PanePageInstanceIds } from '@/pane-page/types/PanePageInstanceIds';

export type PendingPanePageNavigation = {
  pathname: string | undefined;
  panePageInstanceIds: PanePageInstanceIds;
};
