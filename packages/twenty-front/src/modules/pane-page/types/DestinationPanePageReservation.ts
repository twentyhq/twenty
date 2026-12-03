import { type PanePageInstanceIds } from '@/pane-page/types/PanePageInstanceIds';

export type DestinationPanePageReservation = {
  pathname: string | undefined;
  panePageInstanceIds: PanePageInstanceIds;
};
