import { type Path } from 'react-router-dom';

import { type SplitViewPaneLocations } from '@/app/routing/split-view/types/SplitViewPaneLocations';
import { buildSplitViewPathFromPaneLocations } from '@/app/routing/split-view/utils/buildSplitViewPathFromPaneLocations';
import { type PanePosition } from '@/pane-page/types/PanePosition';

export const getSplitViewPaneNavigationDestination = ({
  sourcePanePosition,
  paneLocations: { firstPaneLocation, secondPaneLocation },
  destinationLocation,
  shouldStayInPane = false,
}: {
  sourcePanePosition: PanePosition;
  paneLocations: SplitViewPaneLocations;
  destinationLocation: Path;
  shouldStayInPane?: boolean;
}): { splitViewPath: string | null; destinationPanePosition: PanePosition } => {
  const sourceLocation =
    sourcePanePosition === 'first' ? firstPaneLocation : secondPaneLocation;
  const isDestinationInSourcePane =
    shouldStayInPane ||
    destinationLocation.pathname === sourceLocation.pathname;

  if (isDestinationInSourcePane && sourcePanePosition === 'first') {
    return {
      splitViewPath: buildSplitViewPathFromPaneLocations({
        firstPaneLocation: destinationLocation,
        secondPaneLocation,
      }),
      destinationPanePosition: 'first',
    };
  }

  const isSecondPanePageMovedToFirst =
    !isDestinationInSourcePane &&
    sourcePanePosition === 'second' &&
    firstPaneLocation.type === 'list';

  return {
    splitViewPath: buildSplitViewPathFromPaneLocations({
      firstPaneLocation: isSecondPanePageMovedToFirst
        ? secondPaneLocation
        : firstPaneLocation,
      secondPaneLocation: destinationLocation,
    }),
    destinationPanePosition: 'second',
  };
};
