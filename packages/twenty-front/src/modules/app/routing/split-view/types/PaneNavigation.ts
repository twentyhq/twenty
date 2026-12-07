import { type To } from 'react-router-dom';

import { type PanePosition } from '@/pane-page/types/PanePosition';

export type PaneNavigation = {
  to: To;
  destinationPanePosition: PanePosition;
  isSecondPanePageMovedToFirst: boolean;
};
