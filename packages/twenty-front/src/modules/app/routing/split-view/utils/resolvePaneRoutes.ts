import { createPath, type Path } from 'react-router-dom';
import { AppPath } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { type ResolvedPaneRoutes } from '@/app/routing/split-view/types/ResolvedPaneRoutes';
import { getPaneRoute } from '@/app/routing/split-view/utils/getPaneRoute';
import { isSplitViewPaneRoute } from '@/app/routing/split-view/utils/isSplitViewPaneRoute';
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
    firstPaneLocation: first.location,
  });

  if (!isSplitViewPaneRoute(second)) {
    return { type: 'redirect', to: AppPath.NotFound };
  }

  if (!canDisplaySplitView) {
    return {
      type: 'redirect',
      to: second.standaloneDetailPath ?? createPath(second.location),
    };
  }

  if (!isSplitViewPaneRoute(first)) {
    return { type: 'redirect', to: AppPath.NotFound };
  }

  return { type: 'split', first, second };
};
