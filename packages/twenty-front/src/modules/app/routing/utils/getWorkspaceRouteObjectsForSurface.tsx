import {
  type WorkspaceRouteObject,
  type WorkspaceSurfaceType,
} from '@/app/routing/types/WorkspaceRouteObject';
import { RouteContextStoreEffects } from '@/context-store/components/RouteContextStoreEffects';

const getWorkspaceRouteObjects = (
  routeObjects: WorkspaceRouteObject[],
  surface: WorkspaceSurfaceType,
  shouldMountRouteContextStoreEffects: boolean,
): WorkspaceRouteObject[] =>
  routeObjects.flatMap((routeObject) => {
    const isStructuralRoute = routeObject.children !== undefined;
    const isAvailableOnSurface =
      routeObject.handle?.workspaceSurfaces.includes(surface) ??
      (isStructuralRoute || surface === 'main');

    if (!isAvailableOnSurface) {
      return [];
    }

    const children = isStructuralRoute
      ? getWorkspaceRouteObjects(routeObject.children ?? [], surface, false)
      : undefined;

    if (isStructuralRoute && children?.length === 0) {
      return [];
    }

    return [
      {
        ...routeObject,
        element: shouldMountRouteContextStoreEffects ? (
          <>
            <RouteContextStoreEffects />
            {routeObject.element}
          </>
        ) : (
          routeObject.element
        ),
        children,
      },
    ];
  });

// One set of route context store effects per surface: the main one sits above its routes, while the
// side panel remounts per location, so its effects live inside the routed tree.
export const getWorkspaceRouteObjectsForSurface = (
  routeObjects: WorkspaceRouteObject[],
  surface: WorkspaceSurfaceType,
) => getWorkspaceRouteObjects(routeObjects, surface, surface === 'side-panel');
