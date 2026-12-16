import { RouterProvider } from 'react-router-dom';

import { AppNavigatorProvider } from '@/app/components/AppNavigatorProvider';
import { useCreateWorkspaceAppRouter } from '@/app/hooks/useCreateWorkspaceAppRouter';
import { currentUserState } from '@/auth/states/currentUserState';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { handleRouterError } from '@/error-handler/utils/handleRouterError';
import { PanePageHistoryEffect } from '@/pane-page/components/PanePageHistoryEffect';

export const WorkspaceApp = () => {
  const currentUser = useAtomStateValue(currentUserState);

  const isAdminPageEnabled =
    (currentUser?.canImpersonate || currentUser?.canAccessFullAdminPanel) ??
    false;

  const { router, workspaceRouteObjects } = useCreateWorkspaceAppRouter({
    isAdminPageEnabled,
  });

  return (
    <AppNavigatorProvider router={router}>
      <PanePageHistoryEffect
        router={router}
        routeObjects={workspaceRouteObjects}
      />
      <RouterProvider
        useTransitions={false}
        router={router}
        onError={handleRouterError}
      />
    </AppNavigatorProvider>
  );
};
