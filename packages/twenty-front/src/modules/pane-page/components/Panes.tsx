import { createPath, Navigate, useLocation } from 'react-router-dom';
import { AppPath } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { SPLIT_VIEW_ROUTE_PATHS } from '@/app/routing/split-view/constants/SplitViewRoutePaths';
import { parseSplitViewPaneLocationsFromPath } from '@/app/routing/split-view/utils/parseSplitViewPaneLocationsFromPath';
import { Pane } from '@/pane-page/components/Pane';
import { useCanDisplaySplitView } from '@/pane-page/hooks/useCanDisplaySplitView';
import { isMatchingLocation } from '~/utils/isMatchingLocation';

export const Panes = () => {
  const location = useLocation();
  const canDisplaySplitView = useCanDisplaySplitView();

  const paneLocations = parseSplitViewPaneLocationsFromPath(location);
  const isSplitViewPath = Object.values(SPLIT_VIEW_ROUTE_PATHS).some((path) =>
    isMatchingLocation(location, path),
  );

  if (isSplitViewPath && !isDefined(paneLocations)) {
    return <Navigate to={AppPath.NotFound} replace />;
  }

  if (isDefined(paneLocations) && !canDisplaySplitView) {
    return (
      <Navigate to={createPath(paneLocations.secondPaneLocation)} replace />
    );
  }

  return (
    <>
      <Pane
        panePosition="first"
        location={paneLocations?.firstPaneLocation ?? location}
        isInSplitView={isDefined(paneLocations)}
        hasListPaneWidth={
          paneLocations?.firstPaneLocation.type === 'list' &&
          paneLocations.secondPaneLocation.type === 'record'
        }
      />
      {isDefined(paneLocations) && (
        <Pane
          panePosition="second"
          location={paneLocations.secondPaneLocation}
          isInSplitView
        />
      )}
    </>
  );
};
