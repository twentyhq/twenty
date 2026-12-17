import { createPath, type Path } from 'react-router-dom';
import { AppPath } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { type PaneRoute } from '@/app/routing/split-view/types/PaneRoute';
import { type ResolvedPaneRoutes } from '@/app/routing/split-view/types/ResolvedPaneRoutes';
import { getPaneRoute } from '@/app/routing/split-view/utils/getPaneRoute';
import { isSplitViewPaneRoute } from '@/app/routing/split-view/utils/isSplitViewPaneRoute';
import { parseSplitViewPaneLocationsFromPath } from '@/app/routing/split-view/utils/parseSplitViewPaneLocationsFromPath';
import { type WorkspaceRouteObject } from '@/app/routing/types/WorkspaceRouteObject';
import { INBOX_RECORD_INDEX_PATH } from '@/app/routing/constants/InboxRecordIndexPath';
import { getInboxRoute } from '@/app/routing/utils/getInboxRoute';

const getStandalonePanePath = ({
  first,
  second,
}: {
  first: PaneRoute;
  second: PaneRoute;
}) => {
  if (
    first.location.pathname !== INBOX_RECORD_INDEX_PATH ||
    !isDefined(getInboxRoute(second.location.pathname)?.threadId)
  ) {
    return createPath(second.location);
  }

  const viewId = new URLSearchParams(first.location.search).get('viewId');
  const search = new URLSearchParams(second.location.search);

  if (isDefined(viewId)) {
    search.set('viewId', viewId);
  }

  return createPath({ ...second.location, search: search.toString() });
};

export const resolvePaneRoutes = ({
  routeObjects,
  location,
  canDisplaySplitView,
}: {
  routeObjects: WorkspaceRouteObject[];
  location: Path;
  canDisplaySplitView: boolean;
}): ResolvedPaneRoutes => {
  const paneLocations = parseSplitViewPaneLocationsFromPath(location);

  if (!isDefined(paneLocations)) {
    return { type: 'single', first: getPaneRoute({ routeObjects, location }) };
  }

  const first = getPaneRoute({
    routeObjects,
    location: paneLocations.firstPaneLocation,
  });
  const second = getPaneRoute({
    routeObjects,
    location: paneLocations.secondPaneLocation,
  });

  if (
    !isSplitViewPaneRoute({
      ...second,
      firstPanePathname: first.location.pathname,
    })
  ) {
    return { type: 'redirect', to: AppPath.NotFound };
  }

  if (!canDisplaySplitView) {
    return { type: 'redirect', to: getStandalonePanePath({ first, second }) };
  }

  if (!isSplitViewPaneRoute(first)) {
    return { type: 'redirect', to: AppPath.NotFound };
  }

  return { type: 'split', first, second };
};
