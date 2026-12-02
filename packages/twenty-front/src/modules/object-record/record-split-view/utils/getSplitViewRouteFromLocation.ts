import { type Location } from 'react-router-dom';
import { isDefined } from 'twenty-shared/utils';

import { type SplitViewRoute } from '@/object-record/record-split-view/types/SplitViewRoute';
import { getSplitViewCallerState } from '@/object-record/record-split-view/utils/getSplitViewCallerState';
import { getSplitViewHistoryState } from '@/object-record/record-split-view/utils/getSplitViewHistoryState';
import { parseSplitViewPaneLocationsFromPath } from '@/app/routing/split-view/utils/parseSplitViewPaneLocationsFromPath';

export const getSplitViewRouteFromLocation = (
  location: Pick<Location, 'pathname' | 'search' | 'hash' | 'state'>,
): SplitViewRoute | null => {
  const paneLocations = parseSplitViewPaneLocationsFromPath(location);

  if (!isDefined(paneLocations)) {
    return null;
  }

  const callerState = getSplitViewCallerState(location.state);

  return {
    paneLocations: {
      firstPaneLocation: {
        ...paneLocations.firstPaneLocation,
        state: callerState,
      },
      secondPaneLocation: {
        ...paneLocations.secondPaneLocation,
        state: callerState,
      },
    },
    splitViewHistoryState: getSplitViewHistoryState(location.state),
  };
};
