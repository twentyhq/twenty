import { isDefined } from 'twenty-shared/utils';

import { type SplitViewHistoryState } from '@/object-record/record-split-view/types/SplitViewHistoryState';
import { type SplitViewPaneLocations } from '@/object-record/record-split-view/types/SplitViewPaneLocations';
import { getSplitViewPaneLocationFromTo } from '@/object-record/record-split-view/utils/getSplitViewPaneLocationFromTo';
import { getSplitViewPath } from '@/object-record/record-split-view/utils/getSplitViewPath';

export const getSplitViewTrailPageNavigation = ({
  paneLocations,
  splitViewHistoryState,
  trailIndex,
}: {
  paneLocations: SplitViewPaneLocations;
  splitViewHistoryState: SplitViewHistoryState;
  trailIndex: number;
}) => {
  const trailPath = splitViewHistoryState.secondPaneTrail.at(trailIndex);

  if (!isDefined(trailPath)) {
    return null;
  }

  const path = getSplitViewPath({
    ...paneLocations,
    secondPaneLocation: getSplitViewPaneLocationFromTo(trailPath),
  });

  if (!isDefined(path)) {
    return null;
  }

  return {
    path,
    splitViewHistoryState: {
      ...splitViewHistoryState,
      secondPaneTrail: splitViewHistoryState.secondPaneTrail.slice(
        0,
        trailIndex,
      ),
    },
  };
};
