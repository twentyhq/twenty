import { useStore } from 'jotai';
import { type ReactNode, useContext, useMemo } from 'react';
import { UNSAFE_NavigationContext } from 'react-router-dom';
import { assertIsDefinedOrThrow } from 'twenty-shared/utils';

import { AppNavigatorContext } from '@/app/contexts/AppNavigatorContext';
import { useWorkspaceRouteObjects } from '@/app/routing/components/WorkspaceRouteObjectsProvider';
import { PaneContext } from '@/pane-page/contexts/PaneContext';
import { useReturnToSplitViewOrigin } from '@/pane-page/hooks/useReturnToSplitViewOrigin';
import { type PanePosition } from '@/pane-page/types/PanePosition';
import { createPaneContextValue } from '@/pane-page/utils/createPaneContextValue';
import { createPaneNavigator } from '@/pane-page/utils/createPaneNavigator';

type PaneNavigatorProviderProps = {
  panePosition: PanePosition;
  panePageId?: string;
  children: ReactNode;
};

export const PaneNavigatorProvider = ({
  panePosition,
  panePageId,
  children,
}: PaneNavigatorProviderProps) => {
  const parentNavigationContext = useContext(UNSAFE_NavigationContext);
  const parentAppNavigator = useContext(AppNavigatorContext);
  const routeObjects = useWorkspaceRouteObjects();
  const store = useStore();

  assertIsDefinedOrThrow(parentAppNavigator);

  const { returnToSplitViewOrigin } =
    useReturnToSplitViewOrigin(parentAppNavigator);

  const navigationContext = useMemo(
    () => ({
      ...parentNavigationContext,
      navigator: createPaneNavigator({
        store,
        routeObjects,
        panePosition,
        panePageId,
        parentNavigator: parentNavigationContext.navigator,
        parentAppNavigator,
      }),
    }),
    [
      panePageId,
      panePosition,
      parentAppNavigator,
      parentNavigationContext,
      routeObjects,
      store,
    ],
  );

  const pane = useMemo(
    () =>
      createPaneContextValue({
        store,
        routeObjects,
        panePosition,
        panePageId,
        parentAppNavigator,
        returnToSplitViewOrigin,
      }),
    [
      panePageId,
      panePosition,
      parentAppNavigator,
      returnToSplitViewOrigin,
      routeObjects,
      store,
    ],
  );

  return (
    <UNSAFE_NavigationContext.Provider value={navigationContext}>
      <AppNavigatorContext.Provider value={navigationContext.navigator}>
        <PaneContext.Provider value={pane}>{children}</PaneContext.Provider>
      </AppNavigatorContext.Provider>
    </UNSAFE_NavigationContext.Provider>
  );
};
