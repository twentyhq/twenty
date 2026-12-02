import { type SplitViewHistoryState } from '@/object-record/record-split-view/types/SplitViewHistoryState';
import { type SplitViewPane } from '@/object-record/record-split-view/types/SplitViewPane';
import { type SplitViewPaneLocations } from '@/object-record/record-split-view/types/SplitViewPaneLocations';

export type SplitViewState = {
  paneLocations: SplitViewPaneLocations;
  splitViewHistoryState: SplitViewHistoryState;
  hiddenPane: SplitViewPane | null;
  togglePane: (pane: SplitViewPane) => void;
  revealSecondPane: () => void;
};
