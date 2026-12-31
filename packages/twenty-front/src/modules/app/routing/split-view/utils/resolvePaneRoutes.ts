import { createPath, type Path } from 'react-router-dom';
import { AppPath } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { type ResolvedPaneRoutes } from '@/app/routing/split-view/types/ResolvedPaneRoutes';
import { getPaneRoute } from '@/app/routing/split-view/utils/getPaneRoute';
import { isSplitViewFirstPaneRoute } from '@/app/routing/split-view/utils/isSplitViewFirstPaneRoute';
import { isSplitViewSecondPaneRoute } from '@/app/routing/split-view/utils/isSplitViewSecondPaneRoute';
import { parseSplitViewPaneLocationsFromPath } from '@/app/routing/split-view/utils/parseSplitViewPaneLocationsFromPath';
import { type WorkspaceRouteObject } from '@/app/routing/types/WorkspaceRouteObject';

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

  if (!isSplitViewSecondPaneRoute(second)) {
    return { type: 'redirect', to: AppPath.NotFound };
  }

  if (!canDisplaySplitView) {
    return { type: 'redirect', to: createPath(second.location) };
  }

  if (!isSplitViewFirstPaneRoute(first)) {
    return { type: 'redirect', to: AppPath.NotFound };
  }

  return { type: 'split', first, second };
};
