import { type PanePageInstanceIds } from '@/pane-page/types/PanePageInstanceIds';

export type PreparedPanePageNavigation = {
  pathname: string | undefined;
  panePageInstanceIds: PanePageInstanceIds;
};
