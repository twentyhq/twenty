import { useStore } from 'jotai';
import { type ReactNode, useMemo } from 'react';
import {
  type DataRouter,
  type NavigateOptions,
  type To,
} from 'react-router-dom';

import {
  type AppNavigator,
  AppNavigatorContext,
} from '@/app/contexts/AppNavigatorContext';
import { assignPanePageInstanceIdsToNavigation } from '@/pane-page/utils/assignPanePageInstanceIdsToNavigation';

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
    const navigate = (
      to: To,
      state: unknown,
      options: NavigateOptions | undefined,
      replace: boolean,
    ) => {
      const destinationPanePageInstanceId =
        assignPanePageInstanceIdsToNavigation({
          store,
          to,
          panePageInstanceId: options?.panePageInstanceId,
        });

      void router.navigate(to, {
        replace,
        state,
        preventScrollReset: options?.preventScrollReset,
      });

      return destinationPanePageInstanceId;
    };

    return {
      push: (to, state, options) => navigate(to, state, options, false),
      replace: (to, state, options) => navigate(to, state, options, true),
    };
  }, [router, store]);

  return (
    <AppNavigatorContext.Provider value={appNavigator}>
      {children}
    </AppNavigatorContext.Provider>
  );
};
