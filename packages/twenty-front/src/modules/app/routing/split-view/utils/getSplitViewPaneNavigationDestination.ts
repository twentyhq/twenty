import { type Path } from 'react-router-dom';
import { AppPath } from 'twenty-shared/types';

import { type SplitViewPaneLocations } from '@/app/routing/split-view/types/SplitViewPaneLocations';
import { buildSplitViewPathFromPaneLocations } from '@/app/routing/split-view/utils/buildSplitViewPathFromPaneLocations';
import { getPaneRoute } from '@/app/routing/split-view/utils/getPaneRoute';
import { isSplitViewRecordPaneRoute } from '@/app/routing/split-view/utils/isSplitViewRecordPaneRoute';
import { type WorkspaceRouteObject } from '@/app/routing/types/WorkspaceRouteObject';
import { type PanePosition } from '@/pane-page/types/PanePosition';

export const getSplitViewPaneNavigationDestination = ({
  routeObjects,
  sourcePanePosition,
  paneLocations: { firstPaneLocation, secondPaneLocation },
  destinationLocation,
  shouldStayInPane = false,
}: {
  routeObjects: WorkspaceRouteObject[];
  sourcePanePosition: PanePosition;
  paneLocations: SplitViewPaneLocations;
  destinationLocation: Path;
  shouldStayInPane?: boolean;
}): { splitViewPath: string | null; destinationPanePosition: PanePosition } => {
  const sourceLocation =
    sourcePanePosition === 'first' ? firstPaneLocation : secondPaneLocation;
  const firstPaneRoute = getPaneRoute({
    routeObjects,
    location: firstPaneLocation,
  });
  const isNavigationKeptInFirstPane =
    sourcePanePosition === 'first' &&
    !isSplitViewRecordPaneRoute(firstPaneRoute);
  const isDestinationInSourcePane =
    shouldStayInPane ||
    isNavigationKeptInFirstPane ||
    destinationLocation.pathname === sourceLocation.pathname;

  if (isDestinationInSourcePane && sourcePanePosition === 'first') {
    return {
      splitViewPath: buildSplitViewPathFromPaneLocations({
        routeObjects,
        firstPaneLocation: destinationLocation,
        secondPaneLocation,
      }),
      destinationPanePosition: 'first',
    };
  }

  const isSecondPanePageMovedToFirst =
    !isDestinationInSourcePane &&
    sourcePanePosition === 'second' &&
    firstPaneRoute.routePath === AppPath.RecordIndexPage;

  return {
    splitViewPath: buildSplitViewPathFromPaneLocations({
      routeObjects,
      firstPaneLocation: isSecondPanePageMovedToFirst
        ? secondPaneLocation
        : firstPaneLocation,
      secondPaneLocation: destinationLocation,
    }),
    destinationPanePosition: 'second',
  };
};
