import { type useStore } from 'jotai';
import { createPath, type Path, resolvePath } from 'react-router-dom';
import { isDefined } from 'twenty-shared/utils';

import { type AppNavigator } from '@/app/contexts/AppNavigatorContext';
import { buildSplitViewPathFromPaneLocations } from '@/app/routing/split-view/utils/buildSplitViewPathFromPaneLocations';
import { type WorkspaceRouteObject } from '@/app/routing/types/WorkspaceRouteObject';
import { focusedPanePositionState } from '@/pane-page/states/focusedPanePositionState';
import { pendingFocusedPanePositionState } from '@/pane-page/states/pendingFocusedPanePositionState';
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
  returnToSplitViewOrigin,
}: {
  store: ReturnType<typeof useStore>;
  routeObjects: WorkspaceRouteObject[];
  panePosition: PanePosition;
  panePageId?: string;
  parentAppNavigator: AppNavigator;
  returnToSplitViewOrigin: (firstPaneLocation: Path) => void;
}): PaneContextValue => {
  const getLocationOfPane = (locatedPanePosition = panePosition) => {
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
    getLocation: getLocationOfPane,
    openInSecondPane: ({ to, options }) => {
      const firstPaneLocation = getLocationOfPane('first');
      const splitViewPath = isDefined(firstPaneLocation)
        ? buildSplitViewPathFromPaneLocations({
            routeObjects,
            firstPaneLocation,
            secondPaneLocation: resolvePath(to),
          })
        : null;

      if (isDefined(splitViewPath)) {
        store.set(pendingFocusedPanePositionState.atom, 'second');
      }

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
        navigate:
          options?.replace === true
            ? parentAppNavigator.replace
            : parentAppNavigator.push,
        to,
        state: options?.state,
        options,
        shouldStayInPane: true,
      }),
    openOutsideSplitView: ({ to, options }) => {
      parentAppNavigator.push(to, options?.state, options);
    },
    openInFullPage: () => {
      const paneLocation = getLocationOfPane(panePosition);

      if (isDefined(paneLocation)) {
        parentAppNavigator.push(createPath(paneLocation));
      }
    },
    closeSecondPane: () => {
      const firstPaneLocation = getLocationOfPane('first');

      if (isDefined(firstPaneLocation)) {
        returnToSplitViewOrigin(firstPaneLocation);
      }
    },
  };
};
