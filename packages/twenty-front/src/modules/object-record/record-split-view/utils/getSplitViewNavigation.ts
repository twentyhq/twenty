import { type Path } from 'react-router-dom';
import { isDefined } from 'twenty-shared/utils';

import { type SplitViewPaneLocations } from '@/app/routing/split-view/types/SplitViewPaneLocations';
import { buildSplitViewPathFromPaneLocations } from '@/app/routing/split-view/utils/buildSplitViewPathFromPaneLocations';
import { type PaneNavigation } from '@/object-record/record-split-view/types/PaneNavigation';
import { type PanePosition } from '@/pane-page/types/PanePosition';

export const getSplitViewNavigation = ({
  sourcePanePosition,
  paneLocations: { firstPaneLocation, secondPaneLocation },
  destinationLocation,
  shouldStayInPane = false,
}: {
  sourcePanePosition: PanePosition;
  paneLocations: SplitViewPaneLocations;
  destinationLocation: Path;
  shouldStayInPane?: boolean;
}): PaneNavigation | null => {
  const sourceLocation =
    sourcePanePosition === 'first' ? firstPaneLocation : secondPaneLocation;
  const isDestinationInSourcePane =
    shouldStayInPane ||
    destinationLocation.pathname === sourceLocation.pathname;
  const destinationPanePosition = isDestinationInSourcePane
    ? sourcePanePosition
    : 'second';
  const isSecondPanePageMovedToFirst =
    !isDestinationInSourcePane &&
    sourcePanePosition === 'second' &&
    firstPaneLocation.type === 'list';
  const retainedFirstPaneLocation = isSecondPanePageMovedToFirst
    ? secondPaneLocation
    : firstPaneLocation;

  const path = buildSplitViewPathFromPaneLocations({
    firstPaneLocation:
      destinationPanePosition === 'first'
        ? destinationLocation
        : retainedFirstPaneLocation,
    secondPaneLocation:
      destinationPanePosition === 'second'
        ? destinationLocation
        : secondPaneLocation,
  });

  if (!isDefined(path)) {
    return null;
  }

  return { to: path, destinationPanePosition, isSecondPanePageMovedToFirst };
};
