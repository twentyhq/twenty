import { type Location } from 'react-router-dom';
import { isDefined } from 'twenty-shared/utils';

import { type SplitViewRoute } from '@/object-record/record-split-view/types/SplitViewRoute';
import { extractCallerStateFromSplitViewLocationState } from '@/object-record/record-split-view/utils/extractCallerStateFromSplitViewLocationState';
import { parseSplitViewHistoryStateFromLocationState } from '@/object-record/record-split-view/utils/parseSplitViewHistoryStateFromLocationState';
import { parseSplitViewPaneLocationsFromPath } from '@/app/routing/split-view/utils/parseSplitViewPaneLocationsFromPath';

export const parseSplitViewRouteFromLocation = (
  location: Pick<Location, 'pathname' | 'search' | 'hash' | 'state'>,
): SplitViewRoute | null => {
  const paneLocations = parseSplitViewPaneLocationsFromPath(location);

  if (!isDefined(paneLocations)) {
    return null;
  }

  const callerState = extractCallerStateFromSplitViewLocationState(
    location.state,
  );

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
    splitViewHistoryState: parseSplitViewHistoryStateFromLocationState(
      location.state,
    ),
  };
};
