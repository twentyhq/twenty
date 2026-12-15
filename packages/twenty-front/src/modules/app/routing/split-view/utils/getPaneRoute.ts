import { matchRoutes, type Path } from 'react-router-dom';

import { type PaneRoute } from '@/app/routing/split-view/types/PaneRoute';
import { type WorkspaceRouteObject } from '@/app/routing/types/WorkspaceRouteObject';

export const getPaneRoute = ({
  routeObjects,
  location,
}: {
  routeObjects: WorkspaceRouteObject[];
  location: Path;
}): PaneRoute => {
  const routeMatch = matchRoutes(routeObjects, location)?.at(-1);

  return {
    location,
    routePath: routeMatch?.route.path,
    params: routeMatch?.params ?? {},
  };
};
