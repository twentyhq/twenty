import { useStore } from 'jotai';
import { type ReactNode, useMemo } from 'react';
import { type NavigateOptions, type To, useNavigate } from 'react-router-dom';

import {
  type AppNavigator,
  AppNavigatorContext,
} from '@/app/contexts/AppNavigatorContext';
import { preparePanePageNavigation } from '@/pane-page/utils/preparePanePageNavigation';

export const MemoryRouterAppNavigatorProvider = ({
  children,
}: {
  children: ReactNode;
}) => {
  const store = useStore();
  const navigate = useNavigate();

  const appNavigator = useMemo<AppNavigator>(() => {
    const navigateInMemoryRouter = (
      to: To,
      state: unknown,
      options: NavigateOptions | undefined,
      replace: boolean,
    ) => {
      const destinationPanePageInstanceId = preparePanePageNavigation({
        store,
        to,
        panePageInstanceId: options?.panePageInstanceId,
      });

      void navigate(to, { replace, state });

      return destinationPanePageInstanceId;
    };

    return {
      push: (to, state, options) =>
        navigateInMemoryRouter(to, state, options, false),
      replace: (to, state, options) =>
        navigateInMemoryRouter(to, state, options, true),
    };
  }, [navigate, store]);

  return (
    <AppNavigatorContext.Provider value={appNavigator}>
      {children}
    </AppNavigatorContext.Provider>
  );
};
