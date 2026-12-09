import { type Path, resolvePath, type To } from 'react-router-dom';
import { isDefined } from 'twenty-shared/utils';

import { getSplitViewPaneNavigationDestination } from '@/app/routing/split-view/utils/getSplitViewPaneNavigationDestination';
import { parseSplitViewPaneLocationsFromPath } from '@/app/routing/split-view/utils/parseSplitViewPaneLocationsFromPath';
import { type WorkspaceRouteObject } from '@/app/routing/types/WorkspaceRouteObject';
import { type PanePosition } from '@/pane-page/types/PanePosition';

export const getPaneNavigationDestination = ({
  routeObjects,
  currentLocation,
  to,
  sourcePanePosition,
  shouldStayInPane,
}: {
  routeObjects: WorkspaceRouteObject[];
  currentLocation: Path | undefined;
  to: To;
  sourcePanePosition: PanePosition;
  shouldStayInPane?: boolean;
}): { to: To; destinationPanePosition: PanePosition } => {
  const paneLocations = isDefined(currentLocation)
    ? parseSplitViewPaneLocationsFromPath(currentLocation)
    : null;

  if (!isDefined(paneLocations)) {
    return { to, destinationPanePosition: 'first' };
  }

  const sourceLocation =
    sourcePanePosition === 'first'
      ? paneLocations.firstPaneLocation
      : paneLocations.secondPaneLocation;

  const { splitViewPath, destinationPanePosition } =
    getSplitViewPaneNavigationDestination({
      routeObjects,
      sourcePanePosition,
      paneLocations,
      destinationLocation: resolvePath(to, sourceLocation.pathname),
      shouldStayInPane,
    });

  return isDefined(splitViewPath)
    ? { to: splitViewPath, destinationPanePosition }
    : { to, destinationPanePosition: 'first' };
};
