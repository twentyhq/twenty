import { RECORD_SPLIT_VIEW_LIST_PANE_CONSTRAINTS } from '@/object-record/record-split-view/constants/RecordSplitViewListPaneConstraints';
import { RECORD_SPLIT_VIEW_RECORD_PANE_MIN_WIDTH } from '@/object-record/record-split-view/constants/RecordSplitViewRecordPaneMinWidth';

export const getRecordSplitViewListPaneMaxWidth = (splitViewWidth: number) =>
  Math.max(
    RECORD_SPLIT_VIEW_LIST_PANE_CONSTRAINTS.min,
    Math.min(
      RECORD_SPLIT_VIEW_LIST_PANE_CONSTRAINTS.max,
      splitViewWidth - RECORD_SPLIT_VIEW_RECORD_PANE_MIN_WIDTH,
    ),
  );
