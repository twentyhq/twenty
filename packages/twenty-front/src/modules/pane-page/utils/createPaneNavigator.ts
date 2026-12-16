import { type useStore } from 'jotai';
import { type Navigator } from 'react-router-dom';

import { type AppNavigator } from '@/app/contexts/AppNavigatorContext';
import { type WorkspaceRouteObject } from '@/app/routing/types/WorkspaceRouteObject';
import { type PanePosition } from '@/pane-page/types/PanePosition';
import { navigateFromPane } from '@/pane-page/utils/navigateFromPane';

export const createPaneNavigator = ({
  store,
  routeObjects,
  panePosition,
  panePageId,
  parentNavigator,
  parentAppNavigator,
}: {
  store: ReturnType<typeof useStore>;
  routeObjects: WorkspaceRouteObject[];
  panePosition: PanePosition;
  panePageId?: string;
  parentNavigator: Navigator;
  parentAppNavigator: AppNavigator;
}): Navigator & AppNavigator => {
  const navigateWith =
    (navigate: AppNavigator['push']): AppNavigator['push'] =>
    (to, state, options) =>
      navigateFromPane({
        store,
        routeObjects,
        panePosition,
        panePageId,
        navigate,
        to,
        state,
        options,
      });

  return {
    ...parentNavigator,
    push: navigateWith(parentAppNavigator.push),
    replace: navigateWith(parentAppNavigator.replace),
  };
};
