import { type ReactNode, useContext } from 'react';
import {
  createPath,
  type NavigateOptions,
  type Navigator,
  parsePath,
  type To,
  UNSAFE_NavigationContext,
} from 'react-router-dom';
import { isDefined } from 'twenty-shared/utils';

import { AppNavigatorContext } from '@/app/contexts/AppNavigatorContext';
import { type SplitViewPane } from '@/object-record/record-split-view/types/SplitViewPane';
import { type SplitViewPaneLocations } from '@/object-record/record-split-view/types/SplitViewPaneLocations';
import { getSplitViewPath } from '@/object-record/record-split-view/utils/getSplitViewPath';
import { isSplitViewPanePathname } from '@/object-record/record-split-view/utils/isSplitViewPanePathname';

type SplitViewPaneNavigatorProviderProps = {
  pane: SplitViewPane;
  paneLocations: SplitViewPaneLocations | null;
  children: ReactNode;
};

export const SplitViewPaneNavigatorProvider = ({
  pane,
  paneLocations,
  children,
}: SplitViewPaneNavigatorProviderProps) => {
  const parentNavigationContext = useContext(UNSAFE_NavigationContext);
  const parentAppNavigator = useContext(AppNavigatorContext);
  const parentNavigator = parentNavigationContext.navigator;

  if (!isDefined(paneLocations)) {
    return (
      <UNSAFE_NavigationContext.Provider value={parentNavigationContext}>
        <AppNavigatorContext.Provider value={parentAppNavigator}>
          {children}
        </AppNavigatorContext.Provider>
      </UNSAFE_NavigationContext.Provider>
    );
  }

  const getDestination = (to: To) => {
    const destination = parsePath(typeof to === 'string' ? to : createPath(to));

    if (
      !isDefined(destination.pathname) ||
      !isSplitViewPanePathname(destination.pathname)
    ) {
      return to;
    }

    const destinationPaneLocation = {
      pathname: destination.pathname,
      search: destination.search ?? '',
      hash: destination.hash ?? '',
    };

    return (
      getSplitViewPath(
        pane === 'first'
          ? { ...paneLocations, firstPaneLocation: destinationPaneLocation }
          : { ...paneLocations, secondPaneLocation: destinationPaneLocation },
      ) ?? to
    );
  };

  const navigator: Navigator = {
    ...parentNavigator,
    push: (to: To, state?: unknown, options?: NavigateOptions) =>
      parentNavigator.push(getDestination(to), state, options),
    replace: (to: To, state?: unknown, options?: NavigateOptions) =>
      parentNavigator.replace(getDestination(to), state, options),
  };

  return (
    <UNSAFE_NavigationContext.Provider
      value={{ ...parentNavigationContext, navigator }}
    >
      <AppNavigatorContext.Provider value={navigator}>
        {children}
      </AppNavigatorContext.Provider>
    </UNSAFE_NavigationContext.Provider>
  );
};
