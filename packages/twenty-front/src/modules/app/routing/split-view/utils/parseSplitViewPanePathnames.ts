import { matchPath } from 'react-router-dom';
import { isDefined } from 'twenty-shared/utils';

import { SPLIT_VIEW_ROUTE_PATHS } from '@/app/routing/split-view/constants/SplitViewRoutePaths';

export const parseSplitViewPanePathnames = (pathname: string) => {
  const splitViewMatch =
    matchPath(SPLIT_VIEW_ROUTE_PATHS.list, pathname) ??
    matchPath(SPLIT_VIEW_ROUTE_PATHS.record, pathname);

  if (!isDefined(splitViewMatch)) {
    return null;
  }

  const { pathnameBase } = splitViewMatch;

  return {
    first: pathnameBase.slice(0, pathnameBase.lastIndexOf('/')),
    second: pathname.slice(pathnameBase.length),
  };
};
