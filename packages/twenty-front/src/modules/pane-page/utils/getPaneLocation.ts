import { type Path } from 'react-router-dom';
import { isDefined } from 'twenty-shared/utils';

import { parseSplitViewPaneLocationsFromPath } from '@/app/routing/split-view/utils/parseSplitViewPaneLocationsFromPath';
import { type PanePosition } from '@/pane-page/types/PanePosition';

export const getPaneLocation = ({
  location,
  panePosition,
}: {
  location: Path;
  panePosition: PanePosition;
}): Path => {
  const paneLocations = parseSplitViewPaneLocationsFromPath(location);

  if (!isDefined(paneLocations)) {
    return location;
  }

  return panePosition === 'first'
    ? paneLocations.firstPaneLocation
    : paneLocations.secondPaneLocation;
};
