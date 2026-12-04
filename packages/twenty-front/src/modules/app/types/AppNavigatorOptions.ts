import { type NavigateOptions } from 'react-router-dom';

import { type OnDestinationPageInitialization } from '@/app/types/OnDestinationPageInitialization';
import { type PanePosition } from '@/pane-page/types/PanePosition';

export type AppNavigatorOptions = NavigateOptions & {
  onDestinationPageInitialization?: OnDestinationPageInitialization;
  sourcePanePosition?: PanePosition;
  shouldStayInPane?: boolean;
};
