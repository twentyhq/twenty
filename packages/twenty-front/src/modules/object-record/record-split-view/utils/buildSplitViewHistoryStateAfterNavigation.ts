import { isDefined } from 'twenty-shared/utils';

import { type RecordShowParentView } from '@/context-store/types/RecordShowParentView';
import { type SplitViewHistoryState } from '@/object-record/record-split-view/types/SplitViewHistoryState';
import { type SplitViewPane } from '@/object-record/record-split-view/types/SplitViewPane';

export const buildSplitViewHistoryStateAfterNavigation = ({
  currentSplitViewHistoryState,
  secondPaneRevealId,
  displacedListPath,
  destinationPane,
  shouldKeepDestinationParentView,
  parentView,
}: {
  currentSplitViewHistoryState: Pick<
    SplitViewHistoryState,
    'parentViews' | 'initialListPath'
  >;
  secondPaneRevealId?: string;
  displacedListPath?: string;
  destinationPane: SplitViewPane;
  shouldKeepDestinationParentView: boolean;
  parentView?: RecordShowParentView;
}): SplitViewHistoryState => {
  const parentViews = { ...currentSplitViewHistoryState.parentViews };
  if (isDefined(displacedListPath)) {
    parentViews.first = parentViews.second;
  }
  if (!shouldKeepDestinationParentView || isDefined(parentView)) {
    parentViews[destinationPane] = parentView;
  }

  return {
    secondPaneRevealId,
    initialListPath:
      displacedListPath ?? currentSplitViewHistoryState.initialListPath,
    parentViews: Object.values(parentViews).some(isDefined)
      ? parentViews
      : undefined,
  };
};
