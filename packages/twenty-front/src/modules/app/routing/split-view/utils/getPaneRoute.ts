import { matchRoutes, type Path } from 'react-router-dom';
import { isDefined } from 'twenty-shared/utils';

import { type PaneRoute } from '@/app/routing/split-view/types/PaneRoute';
import { type WorkspaceRouteObject } from '@/app/routing/types/WorkspaceRouteObject';

export const getPaneRoute = ({
  routeObjects,
  location,
  firstPaneLocation,
}: {
  routeObjects: WorkspaceRouteObject[];
  location: Path;
  firstPaneLocation?: Path;
}): PaneRoute => {
  const routeMatch = matchRoutes(routeObjects, location)?.at(-1);
  const params = routeMatch?.params ?? {};
  const getSplitViewDetailPath =
    routeMatch?.route.handle?.getSplitViewDetailPath;

  return {
    location,
    routePath: routeMatch?.route.path,
    params,
    standaloneDetailPath: isDefined(firstPaneLocation)
      ? getSplitViewDetailPath?.({
          firstPaneLocation,
          secondPaneLocation: location,
          params,
        })
      : undefined,
  };
};
