import { type ReactNode, useContext, useMemo } from 'react';
import {
  UNSAFE_DataRouterContext,
  UNSAFE_NavigationContext,
} from 'react-router-dom';
import { isDefined } from 'twenty-shared/utils';

import { AppNavigatorContext } from '@/app/contexts/AppNavigatorContext';
import { SplitViewCallerLocationProvider } from '@/object-record/record-split-view/components/SplitViewCallerLocationProvider';
import { type PrepareSplitViewNavigation } from '@/object-record/record-split-view/types/PrepareSplitViewNavigation';
import { type SplitViewPane } from '@/object-record/record-split-view/types/SplitViewPane';
import { createSplitViewDataRouter } from '@/object-record/record-split-view/utils/createSplitViewDataRouter';
import { createSplitViewNavigator } from '@/object-record/record-split-view/utils/createSplitViewNavigator';

type SplitViewPaneNavigatorProviderProps = {
  pane: SplitViewPane;
  prepareNavigation?: PrepareSplitViewNavigation;
  children: ReactNode;
};

export const SplitViewPaneNavigatorProvider = ({
  pane,
  prepareNavigation,
  children,
}: SplitViewPaneNavigatorProviderProps) => {
  const parentNavigationContext = useContext(UNSAFE_NavigationContext);
  const parentDataRouterContext = useContext(UNSAFE_DataRouterContext);
  const parentAppNavigator = useContext(AppNavigatorContext);

  const navigationContext = useMemo(() => {
    if (!isDefined(prepareNavigation)) {
      return parentNavigationContext;
    }
    return {
      ...parentNavigationContext,
      navigator: createSplitViewNavigator({
        navigator: parentNavigationContext.navigator,
        prepareNavigation,
      }),
    };
  }, [prepareNavigation, parentNavigationContext]);
  const dataRouterContext = useMemo(() => {
    if (
      pane !== 'first' ||
      !isDefined(prepareNavigation) ||
      !isDefined(parentDataRouterContext)
    ) {
      return parentDataRouterContext;
    }

    return {
      ...parentDataRouterContext,
      router: createSplitViewDataRouter({
        router: parentDataRouterContext.router,
        prepareNavigation,
      }),
    };
  }, [pane, prepareNavigation, parentDataRouterContext]);

  return (
    <UNSAFE_DataRouterContext.Provider value={dataRouterContext}>
      <UNSAFE_NavigationContext.Provider value={navigationContext}>
        <AppNavigatorContext.Provider
          value={
            isDefined(prepareNavigation)
              ? navigationContext.navigator
              : parentAppNavigator
          }
        >
          {pane === 'first' ? (
            <SplitViewCallerLocationProvider>
              {children}
            </SplitViewCallerLocationProvider>
          ) : (
            children
          )}
        </AppNavigatorContext.Provider>
      </UNSAFE_NavigationContext.Provider>
    </UNSAFE_DataRouterContext.Provider>
  );
};
