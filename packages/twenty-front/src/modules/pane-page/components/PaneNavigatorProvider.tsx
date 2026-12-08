import { useStore } from 'jotai';
import { type ReactNode, useContext, useMemo } from 'react';
import { UNSAFE_NavigationContext } from 'react-router-dom';
import { assertIsDefinedOrThrow } from 'twenty-shared/utils';

import { AppNavigatorContext } from '@/app/contexts/AppNavigatorContext';
import { PaneContext } from '@/pane-page/contexts/PaneContext';
import { type PanePosition } from '@/pane-page/types/PanePosition';
import { createPaneContextValue } from '@/pane-page/utils/createPaneContextValue';
import { createPaneNavigator } from '@/pane-page/utils/createPaneNavigator';

type PaneNavigatorProviderProps = {
  panePosition: PanePosition;
  panePageId?: string;
  isInSplitView: boolean;
  children: ReactNode;
};

export const PaneNavigatorProvider = ({
  panePosition,
  panePageId,
  isInSplitView,
  children,
}: PaneNavigatorProviderProps) => {
  const parentNavigationContext = useContext(UNSAFE_NavigationContext);
  const parentAppNavigator = useContext(AppNavigatorContext);
  const store = useStore();

  assertIsDefinedOrThrow(parentAppNavigator);

  const navigationContext = useMemo(
    () => ({
      ...parentNavigationContext,
      navigator: createPaneNavigator({
        store,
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
      store,
    ],
  );

  const pane = useMemo(
    () =>
      createPaneContextValue({
        store,
        panePosition,
        panePageId,
        isInSplitView,
        parentAppNavigator,
      }),
    [isInSplitView, panePageId, panePosition, parentAppNavigator, store],
  );

  return (
    <UNSAFE_NavigationContext.Provider value={navigationContext}>
      <AppNavigatorContext.Provider value={navigationContext.navigator}>
        <PaneContext.Provider value={pane}>{children}</PaneContext.Provider>
      </AppNavigatorContext.Provider>
    </UNSAFE_NavigationContext.Provider>
  );
};
