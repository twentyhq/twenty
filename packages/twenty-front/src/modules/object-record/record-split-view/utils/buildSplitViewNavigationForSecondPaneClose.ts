import { createPath } from 'react-router-dom';
import { isDefined } from 'twenty-shared/utils';

import { type SplitViewHistoryState } from '@/object-record/record-split-view/types/SplitViewHistoryState';
import { type SplitViewRoute } from '@/object-record/record-split-view/types/SplitViewRoute';
import { buildLocationStateWithSplitViewHistoryState } from '@/object-record/record-split-view/utils/buildLocationStateWithSplitViewHistoryState';
import { buildSplitViewPathRestoringInitialList } from '@/object-record/record-split-view/utils/buildSplitViewPathRestoringInitialList';

export const buildSplitViewNavigationForSecondPaneClose = ({
  paneLocations: { firstPaneLocation },
  splitViewHistoryState: { initialListPath, parentViews },
}: {
  paneLocations: Pick<SplitViewRoute['paneLocations'], 'firstPaneLocation'>;
  splitViewHistoryState: Pick<
    SplitViewRoute['splitViewHistoryState'],
    'initialListPath' | 'parentViews'
  >;
}) => {
  const buildNavigation = (
    path: string,
    splitViewHistoryState: SplitViewHistoryState,
  ) => ({
    path,
    state: buildLocationStateWithSplitViewHistoryState({
      state: firstPaneLocation.state,
      splitViewHistoryState,
    }),
  });

  const firstPanePath = createPath(firstPaneLocation);
  if (firstPaneLocation.type !== 'record') {
    return buildNavigation(firstPanePath, {});
  }

  const firstParentView = parentViews?.first;
  const restoredPath = buildSplitViewPathRestoringInitialList({
    initialListPath,
    recordLocation: firstPaneLocation,
  });
  if (!isDefined(restoredPath)) {
    return buildNavigation(firstPanePath, {
      standaloneRecordPathname: firstPaneLocation.pathname,
      parentViews: isDefined(firstParentView)
        ? { first: firstParentView }
        : undefined,
    });
  }

  return buildNavigation(restoredPath, {
    parentViews: isDefined(firstParentView)
      ? { second: firstParentView }
      : undefined,
  });
};
