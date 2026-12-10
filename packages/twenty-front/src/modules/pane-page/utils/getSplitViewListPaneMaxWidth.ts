import { SPLIT_VIEW_LIST_PANE_WIDTH_CONSTRAINTS } from '@/pane-page/constants/SplitViewListPaneWidthConstraints';
import { SPLIT_VIEW_RECORD_PANE_MIN_WIDTH } from '@/pane-page/constants/SplitViewRecordPaneMinWidth';

export const getSplitViewListPaneMaxWidth = (panesWidth: number) =>
  Math.max(
    SPLIT_VIEW_LIST_PANE_WIDTH_CONSTRAINTS.min,
    Math.min(
      SPLIT_VIEW_LIST_PANE_WIDTH_CONSTRAINTS.max,
      panesWidth - SPLIT_VIEW_RECORD_PANE_MIN_WIDTH,
    ),
  );
