import { type ReactNode, useContext, useMemo } from 'react';
import { type Navigator, UNSAFE_NavigationContext } from 'react-router-dom';
import { assertIsDefinedOrThrow } from 'twenty-shared/utils';

import {
  type AppNavigator,
  AppNavigatorContext,
} from '@/app/contexts/AppNavigatorContext';
import { type PanePosition } from '@/pane-page/types/PanePosition';

type SplitViewPaneNavigatorProviderProps = {
  panePosition: PanePosition;
  children: ReactNode;
};

export const SplitViewPaneNavigatorProvider = ({
  panePosition,
  children,
}: SplitViewPaneNavigatorProviderProps) => {
  const parentNavigationContext = useContext(UNSAFE_NavigationContext);
  const parentAppNavigator = useContext(AppNavigatorContext);

  assertIsDefinedOrThrow(parentAppNavigator);

  const navigationContext = useMemo(() => {
    const navigator: Navigator & AppNavigator = {
      ...parentNavigationContext.navigator,
      push: (to, state, options) =>
        parentAppNavigator.push(to, state, {
          ...options,
          sourcePanePosition: panePosition,
        }),
      replace: (to, state, options) =>
        parentAppNavigator.replace(to, state, {
          ...options,
          sourcePanePosition: panePosition,
        }),
    };

    return { ...parentNavigationContext, navigator };
  }, [panePosition, parentAppNavigator, parentNavigationContext]);

  return (
    <UNSAFE_NavigationContext.Provider value={navigationContext}>
      <AppNavigatorContext.Provider value={navigationContext.navigator}>
        {children}
      </AppNavigatorContext.Provider>
    </UNSAFE_NavigationContext.Provider>
  );
};
