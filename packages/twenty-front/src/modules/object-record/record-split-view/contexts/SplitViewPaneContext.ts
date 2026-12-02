import { createContext } from 'react';

import { type SplitViewPane } from '@/object-record/record-split-view/types/SplitViewPane';
import { type SplitViewPaneLocations } from '@/object-record/record-split-view/types/SplitViewPaneLocations';

export type SplitViewPaneContextValue = {
  pane: SplitViewPane;
  paneLocations: SplitViewPaneLocations;
  isOtherPaneHidden: boolean;
  toggleOtherPane: () => void;
  openInPane: (path: string) => void;
  closeSecondPane: () => void;
};

export const SplitViewPaneContext =
  createContext<SplitViewPaneContextValue | null>(null);
