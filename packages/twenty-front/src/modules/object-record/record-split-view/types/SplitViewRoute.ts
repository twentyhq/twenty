import { type SplitViewHistoryState } from '@/object-record/record-split-view/types/SplitViewHistoryState';
import { type SplitViewPaneLocations } from '@/object-record/record-split-view/types/SplitViewPaneLocations';

export type SplitViewRoute = {
  paneLocations: SplitViewPaneLocations;
  splitViewHistoryState: SplitViewHistoryState;
};
