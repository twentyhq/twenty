import { type useStore } from 'jotai';
import { createPath, resolvePath } from 'react-router-dom';
import { isDefined } from 'twenty-shared/utils';

import { type AppNavigator } from '@/app/contexts/AppNavigatorContext';
import { buildSplitViewPathFromPaneLocations } from '@/app/routing/split-view/utils/buildSplitViewPathFromPaneLocations';
import { type WorkspaceRouteObject } from '@/app/routing/types/WorkspaceRouteObject';
import { focusedPanePositionState } from '@/pane-page/states/focusedPanePositionState';
import { type PaneContextValue } from '@/pane-page/types/PaneContextValue';
import { type PanePosition } from '@/pane-page/types/PanePosition';
import { getPaneCurrentLocation } from '@/pane-page/utils/getPaneCurrentLocation';
import { getPaneLocation } from '@/pane-page/utils/getPaneLocation';
import { getPaneNavigationOptions } from '@/pane-page/utils/getPaneNavigationOptions';
import { navigateFromPane } from '@/pane-page/utils/navigateFromPane';

export const createPaneContextValue = ({
  store,
  routeObjects,
  panePosition,
  panePageId,
  parentAppNavigator,
}: {
  store: ReturnType<typeof useStore>;
  routeObjects: WorkspaceRouteObject[];
  panePosition: PanePosition;
  panePageId?: string;
  parentAppNavigator: AppNavigator;
}): PaneContextValue => {
  const getLocationOfPane = (locatedPanePosition: PanePosition) => {
    const currentLocation = getPaneCurrentLocation({
      store,
      panePosition,
      panePageId,
    });

    return isDefined(currentLocation)
      ? getPaneLocation({
          location: currentLocation,
          panePosition: locatedPanePosition,
        })
      : null;
  };

  return {
    panePosition,
    isFocused: () => store.get(focusedPanePositionState.atom) === panePosition,
    getLocation: () => getLocationOfPane(panePosition),
    openInSecondPane: ({ to, options }) => {
      const firstPaneLocation = getLocationOfPane('first');
      const splitViewPath = isDefined(firstPaneLocation)
        ? buildSplitViewPathFromPaneLocations({
            routeObjects,
            firstPaneLocation,
            secondPaneLocation: resolvePath(to),
          })
        : null;

      parentAppNavigator.push(
        splitViewPath ?? to,
        undefined,
        getPaneNavigationOptions({
          store,
          options,
          destinationPanePosition: isDefined(splitViewPath)
            ? 'second'
            : 'first',
        }),
      );
    },
    openInSamePane: ({ to, options }) =>
      navigateFromPane({
        store,
        routeObjects,
        panePosition,
        panePageId,
        navigate: parentAppNavigator.push,
        to,
        options,
        shouldStayInPane: true,
      }),
    openOutsideSplitView: (to) => {
      parentAppNavigator.push(to);
    },
    expandToFullPage: () => {
      const currentLocation = getPaneCurrentLocation({
        store,
        panePosition,
        panePageId,
      });

      if (!isDefined(currentLocation)) {
        return;
      }

      parentAppNavigator.push(
        createPath(getPaneLocation({ location: currentLocation, panePosition })),
        { splitViewPathToRestore: createPath(currentLocation) },
      );
    },
    closeSecondPane: () => {
      const firstPaneLocation = getLocationOfPane('first');

      if (isDefined(firstPaneLocation)) {
        parentAppNavigator.push(createPath(firstPaneLocation));
      }
    },
  };
};
