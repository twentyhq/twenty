import { matchPath } from 'react-router-dom';
import { isDefined } from 'twenty-shared/utils';

import { SPLIT_VIEW_ROUTE_PATHS } from '@/object-record/record-split-view/constants/SplitViewRoutePaths';
import { parseSplitViewPageFromPanePathname } from '@/object-record/record-split-view/utils/parseSplitViewPageFromPanePathname';

export const parseSplitViewPagesFromWorkspacePathname = (pathname: string) => {
  const splitViewMatch =
    matchPath(SPLIT_VIEW_ROUTE_PATHS.list, pathname) ??
    matchPath(SPLIT_VIEW_ROUTE_PATHS.record, pathname);

  if (!isDefined(splitViewMatch)) {
    const first = parseSplitViewPageFromPanePathname(pathname);
    return isDefined(first) ? { first, second: null } : null;
  }

  const { pathnameBase } = splitViewMatch;
  const firstPanePathname = pathnameBase.slice(
    0,
    pathnameBase.lastIndexOf('/'),
  );
  const secondPanePathname = pathname.slice(pathnameBase.length);
  const first = parseSplitViewPageFromPanePathname(firstPanePathname);
  const second = parseSplitViewPageFromPanePathname(secondPanePathname);

  return isDefined(first) ? { first, second } : null;
};
