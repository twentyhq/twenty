import { type ReactNode, useContext, useMemo } from 'react';
import {
  type NavigateOptions,
  type Navigator,
  type RouterNavigateOptions,
  type To,
  UNSAFE_DataRouterContext,
  UNSAFE_NavigationContext,
} from 'react-router-dom';
import { isDefined } from 'twenty-shared/utils';

import { AppNavigatorContext } from '@/app/contexts/AppNavigatorContext';
import { type SplitViewHistoryState } from '@/object-record/record-split-view/types/SplitViewHistoryState';
import { type SplitViewPane } from '@/object-record/record-split-view/types/SplitViewPane';
import { type SplitViewPaneLocations } from '@/object-record/record-split-view/types/SplitViewPaneLocations';
import { getSplitViewNavigation } from '@/object-record/record-split-view/utils/getSplitViewNavigation';
import { getSplitViewPaneLocationFromTo } from '@/object-record/record-split-view/utils/getSplitViewPaneLocationFromTo';
import { getStateWithSplitViewHistoryState } from '@/object-record/record-split-view/utils/getStateWithSplitViewHistoryState';
import { isSplitViewPanePathname } from '@/object-record/record-split-view/utils/isSplitViewPanePathname';

type SplitViewPaneNavigatorProviderProps = {
  pane: SplitViewPane;
  paneLocations: SplitViewPaneLocations | null;
  splitViewHistoryState: SplitViewHistoryState;
  onSecondPaneNavigation: () => void;
  children: ReactNode;
};

export const SplitViewPaneNavigatorProvider = ({
  pane,
  paneLocations,
  splitViewHistoryState,
  onSecondPaneNavigation,
  children,
}: SplitViewPaneNavigatorProviderProps) => {
  const parentNavigationContext = useContext(UNSAFE_NavigationContext);
  const parentDataRouterContext = useContext(UNSAFE_DataRouterContext);
  const parentAppNavigator = useContext(AppNavigatorContext);
  const parentNavigator = parentNavigationContext.navigator;

  const getPaneNavigation = useMemo(() => {
    if (!isDefined(paneLocations)) {
      return null;
    }

    return ({ to, state }: { to: To; state: unknown }) => {
      const destinationLocation = getSplitViewPaneLocationFromTo(to);

      const splitViewNavigation = isSplitViewPanePathname(
        destinationLocation.pathname,
      )
        ? getSplitViewNavigation({
            pane,
            paneLocations,
            splitViewHistoryState,
            destinationLocation,
          })
        : null;

      if (!isDefined(splitViewNavigation)) {
        return { to, state };
      }

      if (splitViewNavigation.destinationPane === 'second') {
        onSecondPaneNavigation();
      }

      return {
        to: splitViewNavigation.path,
        state: getStateWithSplitViewHistoryState({
          state,
          splitViewHistoryState: splitViewNavigation.splitViewHistoryState,
        }),
      };
    };
  }, [onSecondPaneNavigation, pane, paneLocations, splitViewHistoryState]);

  const paneNavigator = useMemo<Navigator | null>(() => {
    if (!isDefined(getPaneNavigation)) {
      return null;
    }

    return {
      ...parentNavigator,
      push: (to: To, state?: unknown, options?: NavigateOptions) => {
        const paneNavigation = getPaneNavigation({ to, state });

        parentNavigator.push(paneNavigation.to, paneNavigation.state, options);
      },
      replace: (to: To, state?: unknown, options?: NavigateOptions) => {
        const paneNavigation = getPaneNavigation({ to, state });

        parentNavigator.replace(
          paneNavigation.to,
          paneNavigation.state,
          options,
        );
      },
    };
  }, [getPaneNavigation, parentNavigator]);

  const navigationContextValue = useMemo(
    () =>
      isDefined(paneNavigator)
        ? { ...parentNavigationContext, navigator: paneNavigator }
        : parentNavigationContext,
    [paneNavigator, parentNavigationContext],
  );

  const dataRouterContextValue = useMemo(() => {
    if (
      pane !== 'first' ||
      !isDefined(parentDataRouterContext) ||
      !isDefined(getPaneNavigation)
    ) {
      return parentDataRouterContext;
    }

    const { router } = parentDataRouterContext;

    const navigate = (
      to: To | number | null,
      options?: RouterNavigateOptions,
    ) => {
      if (typeof to === 'number') {
        return router.navigate(to);
      }

      if (!isDefined(to)) {
        return router.navigate(to, options);
      }

      const paneNavigation = getPaneNavigation({ to, state: options?.state });

      return router.navigate(paneNavigation.to, {
        ...options,
        state: paneNavigation.state,
      });
    };

    return {
      ...parentDataRouterContext,
      router: new Proxy(router, {
        get: (target, property, receiver) =>
          property === 'navigate'
            ? navigate
            : Reflect.get(target, property, receiver),
      }),
    };
  }, [getPaneNavigation, pane, parentDataRouterContext]);

  return (
    <UNSAFE_DataRouterContext.Provider value={dataRouterContextValue}>
      <UNSAFE_NavigationContext.Provider value={navigationContextValue}>
        <AppNavigatorContext.Provider
          value={paneNavigator ?? parentAppNavigator}
        >
          {children}
        </AppNavigatorContext.Provider>
      </UNSAFE_NavigationContext.Provider>
    </UNSAFE_DataRouterContext.Provider>
  );
};
