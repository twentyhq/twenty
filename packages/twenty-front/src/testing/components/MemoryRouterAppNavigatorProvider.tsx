import { useStore } from 'jotai';
import { type ReactNode, useMemo } from 'react';
import { type To, useNavigate } from 'react-router-dom';

import {
  type AppNavigator,
  AppNavigatorContext,
} from '@/app/contexts/AppNavigatorContext';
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
    }: {
      to: To;
      state: unknown;
      shouldReplace: boolean;
    }) => {
      const destinationPanePageInstanceId = setPendingPanePageNavigation({
        store,
        to,
      });

      void navigate(to, { replace: shouldReplace, state });

      return destinationPanePageInstanceId;
    };

    return {
      push: (to, state) =>
        navigateInMemoryRouter({ to, state, shouldReplace: false }),
      replace: (to, state) =>
        navigateInMemoryRouter({ to, state, shouldReplace: true }),
    };
  }, [navigate, store]);

  return (
    <AppNavigatorContext.Provider value={appNavigator}>
      {children}
    </AppNavigatorContext.Provider>
  );
};
