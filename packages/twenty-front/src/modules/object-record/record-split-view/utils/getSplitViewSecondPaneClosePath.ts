import { createPath, matchPath } from 'react-router-dom';
import { AppPath } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { type SplitViewHistoryState } from '@/object-record/record-split-view/types/SplitViewHistoryState';
import { type SplitViewPaneLocations } from '@/object-record/record-split-view/types/SplitViewPaneLocations';
import { getSplitViewPaneLocationFromTo } from '@/object-record/record-split-view/utils/getSplitViewPaneLocationFromTo';
import { getSplitViewPath } from '@/object-record/record-split-view/utils/getSplitViewPath';

export const getSplitViewSecondPaneClosePath = ({
  paneLocations,
  splitViewHistoryState,
}: {
  paneLocations: SplitViewPaneLocations;
  splitViewHistoryState: SplitViewHistoryState;
}) => {
  const firstPanePath = createPath(paneLocations.firstPaneLocation);
  const isFirstPaneRecord = isDefined(
    matchPath(AppPath.RecordShowPage, paneLocations.firstPaneLocation.pathname),
  );

  if (!isFirstPaneRecord || !isDefined(splitViewHistoryState.initialListPath)) {
    return firstPanePath;
  }

  return (
    getSplitViewPath({
      firstPaneLocation: getSplitViewPaneLocationFromTo(
        splitViewHistoryState.initialListPath,
      ),
      secondPaneLocation: paneLocations.firstPaneLocation,
    }) ?? firstPanePath
  );
};
