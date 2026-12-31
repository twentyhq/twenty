import { isNonEmptyString } from '@sniptt/guards';
import { createPath } from 'react-router-dom';

import { SPLIT_VIEW_SEARCH_PARAMETER_PREFIX } from '@/app/routing/split-view/constants/SplitViewSearchParameterPrefix';
import { SPLIT_VIEW_SECOND_PANE_URL_FRAGMENT_SEARCH_PARAMETER } from '@/app/routing/split-view/constants/SplitViewSecondPaneUrlFragmentSearchParameter';
import { SPLIT_VIEW_SECOND_PANE_SEARCH_PARAMETER_PREFIX } from '@/app/routing/split-view/constants/SplitViewSecondPaneSearchParameterPrefix';
import { type SplitViewPaneLocations } from '@/app/routing/split-view/types/SplitViewPaneLocations';
import { getPaneRoute } from '@/app/routing/split-view/utils/getPaneRoute';
import { isSplitViewFirstPaneRoute } from '@/app/routing/split-view/utils/isSplitViewFirstPaneRoute';
import { isSplitViewSecondPaneRoute } from '@/app/routing/split-view/utils/isSplitViewSecondPaneRoute';
import { type WorkspaceRouteObject } from '@/app/routing/types/WorkspaceRouteObject';

const LEADING_HASH = /^#/;
const LEADING_SLASHES = /^\/+/;
const TRAILING_SLASHES = /\/+$/;

export const buildSplitViewPathFromPaneLocations = ({
  routeObjects,
  firstPaneLocation,
  secondPaneLocation,
}: SplitViewPaneLocations & { routeObjects: WorkspaceRouteObject[] }) => {
  const firstPanePathname = firstPaneLocation.pathname.replace(
    TRAILING_SLASHES,
    '',
  );
  const secondPanePathname = `/${secondPaneLocation.pathname.replace(LEADING_SLASHES, '')}`;

  const getPaneRouteFromPathname = (pathname: string) =>
    getPaneRoute({
      routeObjects,
      location: { pathname, search: '', hash: '' },
    });

  const arePaneRoutesSplittable =
    isSplitViewFirstPaneRoute(getPaneRouteFromPathname(firstPanePathname)) &&
    isSplitViewSecondPaneRoute(getPaneRouteFromPathname(secondPanePathname));

  if (!arePaneRoutesSplittable) {
    return null;
  }

  const searchParams = new URLSearchParams();

  for (const [key, value] of new URLSearchParams(firstPaneLocation.search)) {
    if (!key.startsWith(SPLIT_VIEW_SEARCH_PARAMETER_PREFIX)) {
      searchParams.append(key, value);
    }
  }

  for (const [key, value] of new URLSearchParams(secondPaneLocation.search)) {
    searchParams.append(
      `${SPLIT_VIEW_SECOND_PANE_SEARCH_PARAMETER_PREFIX}${key}`,
      value,
    );
  }

  if (isNonEmptyString(secondPaneLocation.hash)) {
    searchParams.set(
      SPLIT_VIEW_SECOND_PANE_URL_FRAGMENT_SEARCH_PARAMETER,
      secondPaneLocation.hash.replace(LEADING_HASH, ''),
    );
  }

  return createPath({
    pathname: `${firstPanePathname}/split${secondPanePathname}`,
    search: searchParams.toString(),
    hash: firstPaneLocation.hash,
  });
};
