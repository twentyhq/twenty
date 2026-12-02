import { matchPath } from 'react-router-dom';
import { AppPath } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { matchSplitViewListOrRecordPageFromPathname } from '@/object-record/record-split-view/utils/matchSplitViewListOrRecordPageFromPathname';

export const matchSplitViewListOrRecordPagesFromWorkspacePathname = (
  pathname: string,
) => {
  const splitViewMatch =
    matchPath(AppPath.RecordIndexSplitViewPage, pathname) ??
    matchPath(AppPath.RecordShowSplitViewPage, pathname);

  if (!isDefined(splitViewMatch)) {
    const first = matchSplitViewListOrRecordPageFromPathname(pathname);
    return isDefined(first) ? { first, second: null } : null;
  }

  const { pathnameBase } = splitViewMatch;
  const firstPanePathname = pathnameBase.slice(
    0,
    pathnameBase.lastIndexOf('/'),
  );
  const secondPanePathname = pathname.slice(pathnameBase.length);
  const first = matchSplitViewListOrRecordPageFromPathname(firstPanePathname);
  const second = matchSplitViewListOrRecordPageFromPathname(secondPanePathname);

  return isDefined(first) ? { first, second } : null;
};
