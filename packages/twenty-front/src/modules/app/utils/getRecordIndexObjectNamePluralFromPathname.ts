import { matchPath } from 'react-router-dom';
import { AppPath } from 'twenty-shared/types';

export const getRecordIndexObjectNamePluralFromPathname = (pathname: string) =>
  (
    matchPath(AppPath.RecordIndexPage, pathname) ??
    matchPath(AppPath.RecordIndexSplitViewPage, pathname)
  )?.params.objectNamePlural;
