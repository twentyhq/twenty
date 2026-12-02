import { useMemo } from 'react';
import { useLocation } from 'react-router-dom';
import { isDefined } from 'twenty-shared/utils';

import { type SplitViewRoute } from '@/object-record/record-split-view/types/SplitViewRoute';
import { extractCallerStateFromSplitViewLocationState } from '@/object-record/record-split-view/utils/extractCallerStateFromSplitViewLocationState';
import { parseSplitViewHistoryStateFromLocationState } from '@/object-record/record-split-view/utils/parseSplitViewHistoryStateFromLocationState';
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
    const callerState = extractCallerStateFromSplitViewLocationState(state);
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
      splitViewHistoryState: parseSplitViewHistoryStateFromLocationState(state),
    };
  }, [pathname, search, hash, state]);
};
