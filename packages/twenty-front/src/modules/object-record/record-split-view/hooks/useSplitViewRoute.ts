import { useMemo } from 'react';
import { useLocation } from 'react-router-dom';
import { isDefined } from 'twenty-shared/utils';

import { type SplitViewRoute } from '@/object-record/record-split-view/types/SplitViewRoute';
import { getSplitViewCallerState } from '@/object-record/record-split-view/utils/getSplitViewCallerState';
import { getSplitViewHistoryState } from '@/object-record/record-split-view/utils/getSplitViewHistoryState';
import { parseSplitViewPaneLocationsFromPath } from '@/app/routing/split-view/utils/parseSplitViewPaneLocationsFromPath';

export const useSplitViewRoute = (): SplitViewRoute | null => {
  const { pathname, search, hash, state } = useLocation();

  return useMemo(() => {
    const paneLocations = parseSplitViewPaneLocationsFromPath({
      pathname,
      search,
      hash,
    });
    if (!isDefined(paneLocations)) {
      return null;
    }
    const callerState = getSplitViewCallerState(state);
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
      splitViewHistoryState: getSplitViewHistoryState(state),
    };
  }, [pathname, search, hash, state]);
};
