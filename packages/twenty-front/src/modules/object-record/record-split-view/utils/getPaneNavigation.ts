import { type Path, resolvePath, type To } from 'react-router-dom';
import { isDefined } from 'twenty-shared/utils';

import { parseSplitViewPagesFromWorkspacePathname } from '@/app/routing/split-view/utils/parseSplitViewPagesFromWorkspacePathname';
import { parseSplitViewPaneLocationsFromPath } from '@/app/routing/split-view/utils/parseSplitViewPaneLocationsFromPath';
import { type PaneNavigation } from '@/object-record/record-split-view/types/PaneNavigation';
import { getSplitViewNavigation } from '@/object-record/record-split-view/utils/getSplitViewNavigation';
import { type PanePosition } from '@/pane-page/types/PanePosition';

export const getPaneNavigation = ({
  currentLocation,
  to,
  sourcePanePosition,
  shouldStayInPane,
}: {
  currentLocation: Path;
  to: To;
  sourcePanePosition: PanePosition | undefined;
  shouldStayInPane: boolean | undefined;
}): PaneNavigation => {
  const paneLocations = parseSplitViewPaneLocationsFromPath(currentLocation);
  const sourceLocation =
    sourcePanePosition === 'second'
      ? paneLocations?.secondPaneLocation
      : paneLocations?.firstPaneLocation;
  const destinationLocation = resolvePath(
    to,
    sourceLocation?.pathname ?? currentLocation.pathname,
  );
  const splitViewNavigation =
    isDefined(paneLocations) && isDefined(sourcePanePosition)
      ? getSplitViewNavigation({
          sourcePanePosition,
          paneLocations,
          destinationLocation,
          shouldStayInPane,
        })
      : null;

  if (isDefined(splitViewNavigation)) {
    return splitViewNavigation;
  }

  const destinationPages = parseSplitViewPagesFromWorkspacePathname(
    destinationLocation.pathname,
  );

  return {
    to,
    destinationPanePosition: isDefined(destinationPages?.second)
      ? 'second'
      : 'first',
    isSecondPanePageMovedToFirst: false,
  };
};
