import { createPath, parsePath } from 'react-router-dom';
import { isDefined } from 'twenty-shared/utils';

import { type SplitViewRoute } from '@/object-record/record-split-view/types/SplitViewRoute';
import { parseSplitViewPageFromPanePathname } from '@/app/routing/split-view/utils/parseSplitViewPageFromPanePathname';
import { getStateWithSplitViewHistoryState } from '@/object-record/record-split-view/utils/getStateWithSplitViewHistoryState';
import { buildSplitViewPathFromPaneLocations } from '@/app/routing/split-view/utils/buildSplitViewPathFromPaneLocations';

export const getSplitViewSecondPaneCloseNavigation = ({
  paneLocations: { firstPaneLocation },
  splitViewHistoryState: { initialListPath, parentViews },
}: {
  paneLocations: Pick<SplitViewRoute['paneLocations'], 'firstPaneLocation'>;
  splitViewHistoryState: Pick<
    SplitViewRoute['splitViewHistoryState'],
    'initialListPath' | 'parentViews'
  >;
}) => {
  const path = createPath(firstPaneLocation);
  if (firstPaneLocation.type !== 'record') {
    return {
      path,
      state: getStateWithSplitViewHistoryState({
        state: firstPaneLocation.state,
        splitViewHistoryState: {},
      }),
    };
  }

  const standaloneRecord = {
    path,
    state: getStateWithSplitViewHistoryState({
      state: firstPaneLocation.state,
      splitViewHistoryState: {
        standaloneRecordPathname: firstPaneLocation.pathname,
        parentViews: isDefined(parentViews?.first)
          ? { first: parentViews.first }
          : undefined,
      },
    }),
  };
  if (!isDefined(initialListPath)) {
    return standaloneRecord;
  }

  const { pathname = '', search = '', hash = '' } = parsePath(initialListPath);
  if (parseSplitViewPageFromPanePathname(pathname)?.type !== 'list') {
    return standaloneRecord;
  }

  const restoredPath = buildSplitViewPathFromPaneLocations({
    firstPaneLocation: { pathname, search, hash },
    secondPaneLocation: firstPaneLocation,
  });
  if (!isDefined(restoredPath)) {
    return standaloneRecord;
  }

  return {
    path: restoredPath,
    state: getStateWithSplitViewHistoryState({
      state: firstPaneLocation.state,
      splitViewHistoryState: {
        parentViews: isDefined(parentViews?.first)
          ? { second: parentViews.first }
          : undefined,
      },
    }),
  };
};
