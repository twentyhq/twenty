import { type Path, resolvePath } from 'react-router-dom';
import { isDefined } from 'twenty-shared/utils';

import { buildSplitViewPathFromPaneLocations } from '@/app/routing/split-view/utils/buildSplitViewPathFromPaneLocations';
import { parseSplitViewPaneLocationsFromPath } from '@/app/routing/split-view/utils/parseSplitViewPaneLocationsFromPath';
import { type WorkspaceRouteObject } from '@/app/routing/types/WorkspaceRouteObject';
import { isInboxThreadPagePathname } from '@/inbox/utils/isInboxThreadPagePathname';
import { type PanePosition } from '@/pane-page/types/PanePosition';

const getPaneLocationKeptNextToInboxThread = ({
  location,
  focusedPanePosition,
}: {
  location: Path;
  focusedPanePosition: PanePosition;
}) => {
  const paneLocations = parseSplitViewPaneLocationsFromPath(location);

  if (!isDefined(paneLocations)) {
    return location;
  }

  const isFocusedSecondPaneKept =
    focusedPanePosition === 'second' &&
    !isInboxThreadPagePathname(paneLocations.secondPaneLocation.pathname);

  return isFocusedSecondPaneKept
    ? paneLocations.secondPaneLocation
    : paneLocations.firstPaneLocation;
};

export const getInboxThreadSplitViewPath = ({
  routeObjects,
  location,
  focusedPanePosition,
  inboxThreadPath,
}: {
  routeObjects: WorkspaceRouteObject[];
  location: Path;
  focusedPanePosition: PanePosition;
  inboxThreadPath: string;
}) => {
  const keptPaneLocation = getPaneLocationKeptNextToInboxThread({
    location,
    focusedPanePosition,
  });

  if (keptPaneLocation.pathname === inboxThreadPath) {
    return null;
  }

  return buildSplitViewPathFromPaneLocations({
    routeObjects,
    firstPaneLocation: keptPaneLocation,
    secondPaneLocation: resolvePath(inboxThreadPath),
  });
};
