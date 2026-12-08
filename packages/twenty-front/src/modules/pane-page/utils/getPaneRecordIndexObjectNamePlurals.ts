import { isNonEmptyString } from '@sniptt/guards';
import { matchRoutes } from 'react-router-dom';
import { AppPath } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { type WorkspaceRouteObject } from '@/app/routing/types/WorkspaceRouteObject';
import { type PanePosition } from '@/pane-page/types/PanePosition';
import { getPanePathnames } from '@/pane-page/utils/getPanePathnames';

const getRecordIndexObjectNamePlural = ({
  routeObjects,
  panePathname,
}: {
  routeObjects: WorkspaceRouteObject[];
  panePathname: string | null | undefined;
}) => {
  if (!isDefined(panePathname)) {
    return null;
  }

  const routeMatch = matchRoutes(routeObjects, panePathname)?.at(-1);
  const objectNamePlural = routeMatch?.params.objectNamePlural;

  if (
    routeMatch?.route.path !== AppPath.RecordIndexPage ||
    !isNonEmptyString(objectNamePlural)
  ) {
    return null;
  }

  return objectNamePlural;
};

export const getPaneRecordIndexObjectNamePlurals = ({
  routeObjects,
  pathname,
}: {
  routeObjects: WorkspaceRouteObject[];
  pathname: string;
}): Record<PanePosition, string | null> => {
  const panePathnames = getPanePathnames(pathname);

  return {
    first: getRecordIndexObjectNamePlural({
      routeObjects,
      panePathname: panePathnames.first,
    }),
    second: getRecordIndexObjectNamePlural({
      routeObjects,
      panePathname: panePathnames.second,
    }),
  };
};
