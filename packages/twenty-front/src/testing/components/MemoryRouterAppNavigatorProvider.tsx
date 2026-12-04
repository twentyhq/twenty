import { useStore } from 'jotai';
import { type ReactNode, useMemo } from 'react';
import { type To, useNavigate } from 'react-router-dom';

import {
  type AppNavigator,
  AppNavigatorContext,
} from '@/app/contexts/AppNavigatorContext';
import { type InitializeDestinationPage } from '@/app/types/InitializeDestinationPage';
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
      initializeDestinationPage,
    }: {
      to: To;
      state: unknown;
      shouldReplace: boolean;
      initializeDestinationPage: InitializeDestinationPage | undefined;
    }) => {
      initializeDestinationPage?.(
        setPendingPanePageNavigation({
          store,
          to,
        }),
      );

      void navigate(to, { replace: shouldReplace, state });
    };

    return {
      push: (to, state, options) =>
        navigateInMemoryRouter({
          to,
          state,
          shouldReplace: false,
          initializeDestinationPage: options?.initializeDestinationPage,
        }),
      replace: (to, state, options) =>
        navigateInMemoryRouter({
          to,
          state,
          shouldReplace: true,
          initializeDestinationPage: options?.initializeDestinationPage,
        }),
    };
  }, [navigate, store]);

  return (
    <AppNavigatorContext.Provider value={appNavigator}>
      {children}
    </AppNavigatorContext.Provider>
  );
};
