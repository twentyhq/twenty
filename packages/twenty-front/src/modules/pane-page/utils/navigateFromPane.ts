import { type useStore } from 'jotai';
import { type To } from 'react-router-dom';

import { type AppNavigator } from '@/app/contexts/AppNavigatorContext';
import { getPaneNavigationDestination } from '@/app/routing/split-view/utils/getPaneNavigationDestination';
import { type WorkspaceRouteObject } from '@/app/routing/types/WorkspaceRouteObject';
import { type AppNavigatorOptions } from '@/app/types/AppNavigatorOptions';
import { type PanePosition } from '@/pane-page/types/PanePosition';
import { getPaneCurrentLocation } from '@/pane-page/utils/getPaneCurrentLocation';
import { getPaneNavigationOptions } from '@/pane-page/utils/getPaneNavigationOptions';
import { setPendingSecondPaneFocus } from '@/pane-page/utils/setPendingSecondPaneFocus';

export const navigateFromPane = ({
  store,
  routeObjects,
  panePosition,
  panePageId,
  navigate,
  to,
  state,
  options,
  shouldStayInPane,
}: {
  store: ReturnType<typeof useStore>;
  routeObjects: WorkspaceRouteObject[];
  panePosition: PanePosition;
  panePageId: string | undefined;
  navigate: AppNavigator['push'];
  to: To;
  state?: unknown;
  options: AppNavigatorOptions | undefined;
  shouldStayInPane?: boolean;
}) => {
  const destination = getPaneNavigationDestination({
    routeObjects,
    currentLocation: getPaneCurrentLocation({
      store,
      panePosition,
      panePageId,
    }),
    to,
    sourcePanePosition: panePosition,
    shouldStayInPane,
  });

  if (
    panePosition === 'first' &&
    destination.destinationPanePosition === 'second'
  ) {
    setPendingSecondPaneFocus({ store, to: destination.to });
  }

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
