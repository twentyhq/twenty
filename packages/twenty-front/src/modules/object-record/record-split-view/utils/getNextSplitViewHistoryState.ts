import { isDefined } from 'twenty-shared/utils';

import { type RecordShowParentView } from '@/context-store/types/RecordShowParentView';
import { type SplitViewHistoryState } from '@/object-record/record-split-view/types/SplitViewHistoryState';
import { type SplitViewPane } from '@/object-record/record-split-view/types/SplitViewPane';

export const getNextSplitViewHistoryState = ({
  currentState,
  secondPaneRevealId,
  displacedListPath,
  destinationPane,
  shouldKeepDestinationParentView,
  parentView,
}: {
  currentState: Pick<SplitViewHistoryState, 'parentViews' | 'initialListPath'>;
  secondPaneRevealId?: string;
  displacedListPath?: string;
  destinationPane: SplitViewPane;
  shouldKeepDestinationParentView: boolean;
  parentView?: RecordShowParentView;
}): SplitViewHistoryState => {
  const parentViews = { ...currentState.parentViews };
  if (isDefined(displacedListPath)) {
    parentViews.first = parentViews.second;
  }
  if (!shouldKeepDestinationParentView || isDefined(parentView)) {
    parentViews[destinationPane] = parentView;
  }

  return {
    secondPaneRevealId,
    initialListPath: displacedListPath ?? currentState.initialListPath,
    parentViews: Object.values(parentViews).some(isDefined)
      ? parentViews
      : undefined,
  };
};
