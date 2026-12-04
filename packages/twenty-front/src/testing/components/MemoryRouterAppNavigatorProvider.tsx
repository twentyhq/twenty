import { useStore } from 'jotai';
import { type ReactNode, useMemo } from 'react';
import { type To, useNavigate } from 'react-router-dom';

import {
  type AppNavigator,
  AppNavigatorContext,
} from '@/app/contexts/AppNavigatorContext';
import { type OnDestinationPageInitialization } from '@/app/types/OnDestinationPageInitialization';
import { setPendingPanePageNavigation } from '@/pane-page/utils/setPendingPanePageNavigation';

export const MemoryRouterAppNavigatorProvider = ({
  children,
}: {
  children: ReactNode;
}) => {
  const store = useStore();
  const navigate = useNavigate();

  const appNavigator = useMemo<AppNavigator>(() => {
    const navigateInMemoryRouter = ({
      to,
      state,
      shouldReplace,
      onDestinationPageInitialization,
    }: {
      to: To;
      state: unknown;
      shouldReplace: boolean;
      onDestinationPageInitialization:
        | OnDestinationPageInitialization
        | undefined;
    }) => {
      const destinationPageId = setPendingPanePageNavigation({
        store,
        to,
      });

      onDestinationPageInitialization?.(destinationPageId);

      void navigate(to, { replace: shouldReplace, state });
    };

    return {
      push: (to, state, options) =>
        navigateInMemoryRouter({
          to,
          state,
          shouldReplace: false,
          onDestinationPageInitialization:
            options?.onDestinationPageInitialization,
        }),
      replace: (to, state, options) =>
        navigateInMemoryRouter({
          to,
          state,
          shouldReplace: true,
          onDestinationPageInitialization:
            options?.onDestinationPageInitialization,
        }),
    };
  }, [navigate, store]);

  return (
    <AppNavigatorContext.Provider value={appNavigator}>
      {children}
    </AppNavigatorContext.Provider>
  );
};
