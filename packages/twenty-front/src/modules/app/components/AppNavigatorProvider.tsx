import { useStore } from 'jotai';
import { type ReactNode, useMemo } from 'react';
import { type DataRouter, type To } from 'react-router-dom';

import {
  type AppNavigator,
  AppNavigatorContext,
} from '@/app/contexts/AppNavigatorContext';
import { type InitializeDestinationPage } from '@/app/types/InitializeDestinationPage';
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
      initializeDestinationPage,
    }: {
      to: To;
      state: unknown;
      shouldReplace: boolean;
      preventScrollReset: boolean | undefined;
      initializeDestinationPage: InitializeDestinationPage | undefined;
    }) => {
      initializeDestinationPage?.(
        setPendingPanePageNavigation({
          store,
          to,
        }),
      );

      void router.navigate(to, {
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
          initializeDestinationPage: options?.initializeDestinationPage,
        }),
      replace: (to, state, options) =>
        navigate({
          to,
          state,
          shouldReplace: true,
          preventScrollReset: options?.preventScrollReset,
          initializeDestinationPage: options?.initializeDestinationPage,
        }),
    };
  }, [router, store]);

  return (
    <AppNavigatorContext.Provider value={appNavigator}>
      {children}
    </AppNavigatorContext.Provider>
  );
};
