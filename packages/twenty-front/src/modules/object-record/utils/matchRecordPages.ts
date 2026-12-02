import { matchPath } from 'react-router-dom';
import { AppPath } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { matchRecordPagePath } from '@/object-record/utils/matchRecordPagePath';

export const matchRecordPages = (pathname: string) => {
  const split =
    matchPath(AppPath.RecordIndexSplitViewPage, pathname) ??
    matchPath(AppPath.RecordShowSplitViewPage, pathname);

  if (!isDefined(split)) {
    const first = matchRecordPagePath(pathname);
    return isDefined(first) ? { first, second: null } : null;
  }

  const splitBase = split.pathnameBase;
  const first = matchRecordPagePath(
    splitBase.slice(0, splitBase.lastIndexOf('/')),
  );
  const second = matchRecordPagePath(pathname.slice(splitBase.length));

  return isDefined(first) ? { first, second } : null;
};
