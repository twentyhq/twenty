import { Outlet } from 'react-router-dom';

import { RouteContextStoreEffects } from '@/context-store/components/RouteContextStoreEffects';

export const WorkspaceRoutesLayout = () => (
  <>
    <RouteContextStoreEffects />
    <Outlet />
  </>
);
