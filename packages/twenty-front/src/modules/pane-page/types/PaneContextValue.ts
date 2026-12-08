import { type To } from 'react-router-dom';

import { type AppNavigatorOptions } from '@/app/types/AppNavigatorOptions';
import { type PanePosition } from '@/pane-page/types/PanePosition';

type PaneDestination = {
  to: To;
  options?: AppNavigatorOptions;
};

export type PaneContextValue = {
  panePosition: PanePosition;
  isInSplitView: boolean;
  openInSecondPane: (destination: PaneDestination) => void;
  openInSamePane: (destination: PaneDestination) => void;
  openOutsideSplitView: (destination: PaneDestination) => void;
  closeSecondPane: () => void;
};
