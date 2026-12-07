import { useStore } from 'jotai';
import { type ReactNode, useContext, useMemo } from 'react';
import {
  type Navigator,
  type To,
  UNSAFE_NavigationContext,
} from 'react-router-dom';
import { assertIsDefinedOrThrow, isDefined } from 'twenty-shared/utils';

import {
  type AppNavigator,
  AppNavigatorContext,
} from '@/app/contexts/AppNavigatorContext';
import { getPaneNavigationDestination } from '@/app/routing/split-view/utils/getPaneNavigationDestination';
import { type AppNavigatorOptions } from '@/app/types/AppNavigatorOptions';
import { panePageHistoryState } from '@/pane-page/states/panePageHistoryState';
import { type PanePosition } from '@/pane-page/types/PanePosition';
import { getCurrentPanePageHistoryEntry } from '@/pane-page/utils/getCurrentPanePageHistoryEntry';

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
  const store = useStore();

  assertIsDefinedOrThrow(parentAppNavigator);

  const navigationContext = useMemo(() => {
    const getDestination = (to: To, options?: AppNavigatorOptions) => {
      const currentLocation = getCurrentPanePageHistoryEntry(
        store.get(panePageHistoryState.atom),
      );

      if (!isDefined(currentLocation)) {
        return to;
      }

      return getPaneNavigationDestination({
        currentLocation,
        to,
        sourcePanePosition: panePosition,
        shouldStayInPane: options?.shouldStayInPane,
      });
    };

    const navigator: Navigator & AppNavigator = {
      ...parentNavigationContext.navigator,
      push: (to, state, options) =>
        parentAppNavigator.push(getDestination(to, options), state, options),
      replace: (to, state, options) =>
        parentAppNavigator.replace(getDestination(to, options), state, options),
    };

    return { ...parentNavigationContext, navigator };
  }, [panePosition, parentAppNavigator, parentNavigationContext, store]);

  return (
    <UNSAFE_NavigationContext.Provider value={navigationContext}>
      <AppNavigatorContext.Provider value={navigationContext.navigator}>
        {children}
      </AppNavigatorContext.Provider>
    </UNSAFE_NavigationContext.Provider>
  );
};
