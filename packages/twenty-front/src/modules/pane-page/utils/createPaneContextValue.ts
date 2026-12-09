import { type useStore } from 'jotai';
import { createPath, resolvePath } from 'react-router-dom';
import { isDefined } from 'twenty-shared/utils';

import { type AppNavigator } from '@/app/contexts/AppNavigatorContext';
import { buildSplitViewPathFromPaneLocations } from '@/app/routing/split-view/utils/buildSplitViewPathFromPaneLocations';
import { getPaneNavigationDestination } from '@/app/routing/split-view/utils/getPaneNavigationDestination';
import { parseSplitViewPaneLocationsFromPath } from '@/app/routing/split-view/utils/parseSplitViewPaneLocationsFromPath';
import { focusedPanePositionState } from '@/pane-page/states/focusedPanePositionState';
import { type PaneContextValue } from '@/pane-page/types/PaneContextValue';
import { type PanePosition } from '@/pane-page/types/PanePosition';
import { getPaneCurrentLocation } from '@/pane-page/utils/getPaneCurrentLocation';
import { getPaneLocation } from '@/pane-page/utils/getPaneLocation';
import { getPaneNavigationOptions } from '@/pane-page/utils/getPaneNavigationOptions';

export const createPaneContextValue = ({
  store,
  panePosition,
  panePageId,
  isInSplitView,
  parentAppNavigator,
}: {
  store: ReturnType<typeof useStore>;
  panePosition: PanePosition;
  panePageId?: string;
  isInSplitView: boolean;
  parentAppNavigator: AppNavigator;
}): PaneContextValue => {
  const getCurrentLocation = () =>
    getPaneCurrentLocation({ store, panePosition, panePageId });

  const getFirstPaneLocation = () => {
    const currentLocation = getCurrentLocation();

    if (!isDefined(currentLocation)) {
      return null;
    }

    return (
      parseSplitViewPaneLocationsFromPath(currentLocation)?.firstPaneLocation ??
      currentLocation
    );
  };

  return {
    panePosition,
    isInSplitView,
    isFocused: () => store.get(focusedPanePositionState.atom) === panePosition,
    getLocation: () => {
      const currentLocation = getCurrentLocation();

      return isDefined(currentLocation)
        ? getPaneLocation({ location: currentLocation, panePosition })
        : null;
    },
    openInSecondPane: ({ to, options }) => {
      const firstPaneLocation = getFirstPaneLocation();
      const splitViewPath = isDefined(firstPaneLocation)
        ? buildSplitViewPathFromPaneLocations({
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
    openInSamePane: ({ to, options }) => {
      const destination = getPaneNavigationDestination({
        currentLocation: getCurrentLocation(),
        to,
        sourcePanePosition: panePosition,
        shouldStayInPane: true,
      });

      parentAppNavigator.push(
        destination.to,
        undefined,
        getPaneNavigationOptions({
          store,
          options,
          destinationPanePosition: destination.destinationPanePosition,
        }),
      );
    },
    openOutsideSplitView: ({ to, options }) => {
      parentAppNavigator.push(to, undefined, options);
    },
    closeSecondPane: () => {
      const firstPaneLocation = getFirstPaneLocation();

      if (isDefined(firstPaneLocation)) {
        parentAppNavigator.push(createPath(firstPaneLocation));
      }
    },
  };
};
