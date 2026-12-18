import { useStore } from 'jotai';
import { type ReactNode, useMemo } from 'react';
import { type DataRouter, type To } from 'react-router-dom';

import {
  type AppNavigator,
  AppNavigatorContext,
} from '@/app/contexts/AppNavigatorContext';
import { type OnDestinationPageInitialization } from '@/app/types/OnDestinationPageInitialization';
import { navigateWithPaneTransition } from '@/pane-page/utils/navigateWithPaneTransition';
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
    }: {
      to: To;
      state: unknown;
      shouldReplace: boolean;
      preventScrollReset: boolean | undefined;
      onDestinationPageInitialization:
        | OnDestinationPageInitialization
        | undefined;
    }) => {
      const destinationPageId = setPendingPanePageNavigation({
        store,
        to,
      });

      onDestinationPageInitialization?.(destinationPageId);

      void navigateWithPaneTransition({
        store,
        navigate: () =>
          router.navigate(to, {
            replace: shouldReplace,
            state,
            preventScrollReset,
          }),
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
        }),
      replace: (to, state, options) =>
        navigate({
          to,
          state,
          shouldReplace: true,
          preventScrollReset: options?.preventScrollReset,
          onDestinationPageInitialization:
            options?.onDestinationPageInitialization,
        }),
    };
  }, [router, store]);

  return (
    <AppNavigatorContext.Provider value={appNavigator}>
      {children}
    </AppNavigatorContext.Provider>
  );
};
