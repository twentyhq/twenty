import { type SplitViewHistoryState } from '@/object-record/record-split-view/types/SplitViewHistoryState';
import { type SplitViewPaneLocations } from '@/app/routing/split-view/types/SplitViewPaneLocations';

export type SplitViewRoute = {
  paneLocations: SplitViewPaneLocations;
  splitViewHistoryState: SplitViewHistoryState;
};
