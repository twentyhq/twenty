import { useMemo } from 'react';
import { useLocation } from 'react-router-dom';
import { isDefined } from 'twenty-shared/utils';

import { type SplitViewRoute } from '@/object-record/record-split-view/types/SplitViewRoute';
import { getSplitViewHistoryState } from '@/object-record/record-split-view/utils/getSplitViewHistoryState';
import { getSplitViewPaneLocations } from '@/object-record/record-split-view/utils/getSplitViewPaneLocations';

export const useSplitViewRoute = (): SplitViewRoute | null => {
  const { pathname, search, hash, state } = useLocation();

  return useMemo(() => {
    const paneLocations = getSplitViewPaneLocations({ pathname, search, hash });
    return isDefined(paneLocations)
      ? {
          paneLocations,
          splitViewHistoryState: getSplitViewHistoryState(state),
        }
      : null;
  }, [pathname, search, hash, state]);
};
