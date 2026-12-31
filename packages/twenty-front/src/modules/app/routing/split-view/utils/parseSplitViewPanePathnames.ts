import { matchPath } from 'react-router-dom';
import { isDefined } from 'twenty-shared/utils';

import { SPLIT_VIEW_FIRST_PANE_ROUTE_PATHS } from '@/app/routing/split-view/constants/SplitViewFirstPaneRoutePaths';
import { getSplitViewRoutePath } from '@/app/routing/split-view/utils/getSplitViewRoutePath';

export const parseSplitViewPanePathnames = (pathname: string) => {
  for (const firstPaneRoutePath of SPLIT_VIEW_FIRST_PANE_ROUTE_PATHS) {
    const splitViewMatch = matchPath(
      getSplitViewRoutePath(firstPaneRoutePath),
      pathname,
    );

    if (!isDefined(splitViewMatch)) {
      continue;
    }

    const { pathnameBase } = splitViewMatch;

    return {
      first: pathnameBase.slice(0, pathnameBase.lastIndexOf('/')),
      second: pathname.slice(pathnameBase.length),
    };
  }

  return null;
};
