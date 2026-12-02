import { useWorkspaceRouteObjects } from '@/app/routing/components/WorkspaceRouteObjectsProvider';
import { getWorkspaceRouteObjectsForSurface } from '@/app/routing/utils/getWorkspaceRouteObjectsForSurface';
import { isWorkspaceLocationAvailableOnSurface } from '@/app/routing/utils/isWorkspaceLocationAvailableOnSurface';
import { useWorkspaceSurface } from '@/ui/layout/hooks/useWorkspaceSurface';
import { RoutedFlowStateScopeContext } from '@/ui/utilities/state/contexts/RoutedFlowStateScopeContext';
import { type ReactNode, useMemo } from 'react';
import { type Location, useRoutes } from 'react-router-dom';
import { isDefined } from 'twenty-shared/utils';

export const WorkspaceRoutes = ({
  location,
  fallback = null,
}: {
  location?: Partial<Location> | string;
  fallback?: ReactNode;
}) => {
  const routeObjects = useWorkspaceRouteObjects();
  const workspaceSurface = useWorkspaceSurface();

  const hasLocationOverride = isDefined(location);
  const surfaceRouteObjects = useMemo(
    () =>
      getWorkspaceRouteObjectsForSurface({
        routeObjects,
        surface: workspaceSurface.type,
        hasLocationOverride,
      }),
    [routeObjects, workspaceSurface.type, hasLocationOverride],
  );

  const routedElement = useRoutes(surfaceRouteObjects, location);
  const isLocationAvailable =
    location === undefined ||
    isWorkspaceLocationAvailableOnSurface(
      routeObjects,
      workspaceSurface.type,
      location,
    );

  return (
    <RoutedFlowStateScopeContext.Provider
      value={workspaceSurface.routedFlowStateScopeId ?? null}
    >
      {isLocationAvailable ? (routedElement ?? fallback) : fallback}
    </RoutedFlowStateScopeContext.Provider>
  );
};
