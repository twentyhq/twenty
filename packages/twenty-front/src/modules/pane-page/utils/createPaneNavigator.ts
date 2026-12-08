import { type useStore } from 'jotai';
import { type Navigator } from 'react-router-dom';

import { type AppNavigator } from '@/app/contexts/AppNavigatorContext';
import { getPaneNavigationDestination } from '@/app/routing/split-view/utils/getPaneNavigationDestination';
import { type PanePosition } from '@/pane-page/types/PanePosition';
import { getPaneCurrentLocation } from '@/pane-page/utils/getPaneCurrentLocation';
import { getPaneNavigationOptions } from '@/pane-page/utils/getPaneNavigationOptions';

export const createPaneNavigator = ({
  store,
  panePosition,
  panePageId,
  parentNavigator,
  parentAppNavigator,
}: {
  store: ReturnType<typeof useStore>;
  panePosition: PanePosition;
  panePageId?: string;
  parentNavigator: Navigator;
  parentAppNavigator: AppNavigator;
}): Navigator & AppNavigator => {
  const navigateWith =
    (navigate: AppNavigator['push']): AppNavigator['push'] =>
    (to, state, options) => {
      const destination = getPaneNavigationDestination({
        currentLocation: getPaneCurrentLocation({
          store,
          panePosition,
          panePageId,
        }),
        to,
        sourcePanePosition: panePosition,
      });

      navigate(
        destination.to,
        state,
        getPaneNavigationOptions({
          store,
          options,
          destinationPanePosition: destination.destinationPanePosition,
        }),
      );
    };

  return {
    ...parentNavigator,
    push: navigateWith(parentAppNavigator.push),
    replace: navigateWith(parentAppNavigator.replace),
  };
};
