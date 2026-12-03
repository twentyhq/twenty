import { useStore } from 'jotai';
import { type ReactNode, useMemo } from 'react';
import { type DataRouter, type To } from 'react-router-dom';

import {
  type AppNavigator,
  AppNavigatorContext,
} from '@/app/contexts/AppNavigatorContext';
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
    }: {
      to: To;
      state: unknown;
      shouldReplace: boolean;
      preventScrollReset: boolean | undefined;
    }) => {
      const destinationPanePageInstanceId = setPendingPanePageNavigation({
        store,
        to,
      });

      void router.navigate(to, {
        replace: shouldReplace,
        state,
        preventScrollReset,
      });

      return destinationPanePageInstanceId;
    };

    return {
      push: (to, state, options) =>
        navigate({
          to,
          state,
          shouldReplace: false,
          preventScrollReset: options?.preventScrollReset,
        }),
      replace: (to, state, options) =>
        navigate({
          to,
          state,
          shouldReplace: true,
          preventScrollReset: options?.preventScrollReset,
        }),
    };
  }, [router, store]);

  return (
    <AppNavigatorContext.Provider value={appNavigator}>
      {children}
    </AppNavigatorContext.Provider>
  );
};
