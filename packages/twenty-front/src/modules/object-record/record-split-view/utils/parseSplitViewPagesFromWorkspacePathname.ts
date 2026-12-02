import { matchPath } from 'react-router-dom';
import { AppPath } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { parseSplitViewPageFromPanePathname } from '@/object-record/record-split-view/utils/parseSplitViewPageFromPanePathname';

export const parseSplitViewPagesFromWorkspacePathname = (pathname: string) => {
  const splitViewMatch =
    matchPath(AppPath.RecordIndexSplitViewPage, pathname) ??
    matchPath(AppPath.RecordShowSplitViewPage, pathname);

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
