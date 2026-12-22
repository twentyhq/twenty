import { type Path, resolvePath } from 'react-router-dom';
import { OpenRecordIn } from 'twenty-shared/types';

import { buildSplitViewPathFromPaneLocations } from '@/app/routing/split-view/utils/buildSplitViewPathFromPaneLocations';
import { type WorkspaceRouteObject } from '@/app/routing/types/WorkspaceRouteObject';
import { getPaneLocation } from '@/pane-page/utils/getPaneLocation';

export const getDirectMessagePath = ({
  recordPath,
  openRecordIn,
  location,
  routeObjects,
}: {
  recordPath: string;
  openRecordIn: OpenRecordIn;
  location: Path;
  routeObjects: WorkspaceRouteObject[];
}) => {
  if (openRecordIn !== OpenRecordIn.SPLIT_VIEW) {
    return recordPath;
  }

  const firstPaneLocation = getPaneLocation({
    location,
    panePosition: 'first',
  });

  if (firstPaneLocation.pathname === recordPath) {
    return recordPath;
  }

  return (
    buildSplitViewPathFromPaneLocations({
      routeObjects,
      firstPaneLocation,
      secondPaneLocation: resolvePath(recordPath),
    }) ?? recordPath
  );
};
