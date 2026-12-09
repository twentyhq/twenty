import { type useStore } from 'jotai';
import { createPath, resolvePath } from 'react-router-dom';
import { isDefined } from 'twenty-shared/utils';

import { type AppNavigator } from '@/app/contexts/AppNavigatorContext';
import { buildSplitViewPathFromPaneLocations } from '@/app/routing/split-view/utils/buildSplitViewPathFromPaneLocations';
import { focusedPanePositionState } from '@/pane-page/states/focusedPanePositionState';
import { type PaneContextValue } from '@/pane-page/types/PaneContextValue';
import { type PanePosition } from '@/pane-page/types/PanePosition';
import { getPaneCurrentLocation } from '@/pane-page/utils/getPaneCurrentLocation';
import { getPaneLocation } from '@/pane-page/utils/getPaneLocation';
import { getPaneNavigationOptions } from '@/pane-page/utils/getPaneNavigationOptions';
import { navigateFromPane } from '@/pane-page/utils/navigateFromPane';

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
    isInSplitView,
    isFocused: () => store.get(focusedPanePositionState.atom) === panePosition,
    getLocation: () => getLocationOfPane(panePosition),
    openInSecondPane: ({ to, options }) => {
      const firstPaneLocation = getLocationOfPane('first');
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
    openInSamePane: ({ to, options }) =>
      navigateFromPane({
        store,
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
    closeSecondPane: () => {
      const firstPaneLocation = getLocationOfPane('first');

      if (isDefined(firstPaneLocation)) {
        parentAppNavigator.push(createPath(firstPaneLocation));
      }
    },
  };
};
