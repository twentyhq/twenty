import {
  type WorkspaceRouteObject,
  type WorkspaceSurfaceType,
} from '@/app/routing/types/WorkspaceRouteObject';
import { RouteContextStoreProvider } from '@/context-store/components/RouteContextStoreProvider';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

const getAvailableRouteObjects = ({
  routeObjects,
  surface,
}: {
  routeObjects: WorkspaceRouteObject[];
  surface: WorkspaceSurfaceType;
}): WorkspaceRouteObject[] =>
  routeObjects.flatMap((route) => {
    const isAvailableOnSurface =
      route.handle?.workspaceSurfaces.includes(surface) ??
      (isDefined(route.children) || surface === 'main');

    if (!isAvailableOnSurface) {
      return [];
    }

    if (!isDefined(route.children)) {
      return [{ ...route }];
    }

    const children = getAvailableRouteObjects({
      routeObjects: route.children,
      surface,
    });

    return isNonEmptyArray(children) ? [{ ...route, children }] : [];
  });

export const getWorkspaceRouteObjectsForSurface = ({
  routeObjects,
  surface,
  hasLocationOverride = false,
}: {
  routeObjects: WorkspaceRouteObject[];
  surface: WorkspaceSurfaceType;
  hasLocationOverride?: boolean;
}): WorkspaceRouteObject[] => {
  const availableRoutes = getAvailableRouteObjects({ routeObjects, surface });

  if (surface === 'main' && !hasLocationOverride) {
    return availableRoutes;
  }

  return availableRoutes.map((route) => ({
    ...route,
    element: (
      <>
        <RouteContextStoreProvider />
        {route.element}
      </>
    ),
  }));
};
