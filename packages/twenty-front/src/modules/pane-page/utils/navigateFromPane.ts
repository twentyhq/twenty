import { type useStore } from 'jotai';
import { type To } from 'react-router-dom';

import { type AppNavigator } from '@/app/contexts/AppNavigatorContext';
import { getPaneNavigationDestination } from '@/app/routing/split-view/utils/getPaneNavigationDestination';
import { type AppNavigatorOptions } from '@/app/types/AppNavigatorOptions';
import { type PanePosition } from '@/pane-page/types/PanePosition';
import { getPaneCurrentLocation } from '@/pane-page/utils/getPaneCurrentLocation';
import { getPaneNavigationOptions } from '@/pane-page/utils/getPaneNavigationOptions';

export const navigateFromPane = ({
  store,
  panePosition,
  panePageId,
  navigate,
  to,
  state,
  options,
  shouldStayInPane,
}: {
  store: ReturnType<typeof useStore>;
  panePosition: PanePosition;
  panePageId: string | undefined;
  navigate: AppNavigator['push'];
  to: To;
  state?: unknown;
  options: AppNavigatorOptions | undefined;
  shouldStayInPane?: boolean;
}) => {
  const destination = getPaneNavigationDestination({
    currentLocation: getPaneCurrentLocation({
      store,
      panePosition,
      panePageId,
    }),
    to,
    sourcePanePosition: panePosition,
    shouldStayInPane,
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
