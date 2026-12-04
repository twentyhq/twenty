import { useStore } from 'jotai';
import { type ReactNode, useMemo } from 'react';
import { type DataRouter, type To } from 'react-router-dom';

import {
  type AppNavigator,
  AppNavigatorContext,
} from '@/app/contexts/AppNavigatorContext';
import { type OnDestinationPageInitialization } from '@/app/types/OnDestinationPageInitialization';
import { getPaneNavigation } from '@/object-record/record-split-view/utils/getPaneNavigation';
import { type PanePosition } from '@/pane-page/types/PanePosition';
import { setPendingPanePageNavigation } from '@/pane-page/utils/setPendingPanePageNavigation';

type AppNavigatorProviderProps = {
  router: DataRouter;
  children: ReactNode;
};

export const AppNavigatorProvider = ({
  router,
  children,
}: AppNavigatorProviderProps) => {
  const store = useStore();

  const appNavigator = useMemo<AppNavigator>(() => {
    const navigate = ({
      to,
      state,
      shouldReplace,
      preventScrollReset,
      onDestinationPageInitialization,
      sourcePanePosition,
      shouldStayInPane,
    }: {
      to: To;
      state: unknown;
      shouldReplace: boolean;
      preventScrollReset: boolean | undefined;
      onDestinationPageInitialization:
        | OnDestinationPageInitialization
        | undefined;
      sourcePanePosition: PanePosition | undefined;
      shouldStayInPane: boolean | undefined;
    }) => {
      const paneNavigation = getPaneNavigation({
        currentLocation: router.state.location,
        to,
        sourcePanePosition,
        shouldStayInPane,
      });

      const destinationPageId = setPendingPanePageNavigation({
        store,
        ...paneNavigation,
      });

      onDestinationPageInitialization?.(destinationPageId);

      void router.navigate(paneNavigation.to, {
        replace: shouldReplace,
        state,
        preventScrollReset,
      });
    };

    return {
      push: (to, state, options) =>
        navigate({
          to,
          state,
          shouldReplace: false,
          preventScrollReset: options?.preventScrollReset,
          onDestinationPageInitialization:
            options?.onDestinationPageInitialization,
          sourcePanePosition: options?.sourcePanePosition,
          shouldStayInPane: options?.shouldStayInPane,
        }),
      replace: (to, state, options) =>
        navigate({
          to,
          state,
          shouldReplace: true,
          preventScrollReset: options?.preventScrollReset,
          onDestinationPageInitialization:
            options?.onDestinationPageInitialization,
          sourcePanePosition: options?.sourcePanePosition,
          shouldStayInPane: options?.shouldStayInPane,
        }),
    };
  }, [router, store]);

  return (
    <AppNavigatorContext.Provider value={appNavigator}>
      {children}
    </AppNavigatorContext.Provider>
  );
};
