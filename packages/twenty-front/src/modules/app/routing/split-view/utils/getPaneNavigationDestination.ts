import { type Path, resolvePath, type To } from 'react-router-dom';
import { isDefined } from 'twenty-shared/utils';

import { getSplitViewPathAfterPaneNavigation } from '@/app/routing/split-view/utils/getSplitViewPathAfterPaneNavigation';
import { parseSplitViewPaneLocationsFromPath } from '@/app/routing/split-view/utils/parseSplitViewPaneLocationsFromPath';
import { type PanePosition } from '@/pane-page/types/PanePosition';

export const getPaneNavigationDestination = ({
  currentLocation,
  to,
  sourcePanePosition,
  shouldStayInPane,
}: {
  currentLocation: Path;
  to: To;
  sourcePanePosition: PanePosition;
  shouldStayInPane: boolean | undefined;
}): To => {
  const paneLocations = parseSplitViewPaneLocationsFromPath(currentLocation);

  if (!isDefined(paneLocations)) {
    return to;
  }

  const sourceLocation =
    sourcePanePosition === 'first'
      ? paneLocations.firstPaneLocation
      : paneLocations.secondPaneLocation;

  return (
    getSplitViewPathAfterPaneNavigation({
      sourcePanePosition,
      paneLocations,
      destinationLocation: resolvePath(to, sourceLocation.pathname),
      shouldStayInPane,
    }) ?? to
  );
};
