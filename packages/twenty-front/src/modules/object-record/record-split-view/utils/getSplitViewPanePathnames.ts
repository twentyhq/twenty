import { matchPath } from 'react-router-dom';
import { AppPath } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

export const getSplitViewPanePathnames = (pathname: string) => {
  const match =
    matchPath(AppPath.RecordIndexSplitViewPage, pathname) ??
    matchPath(AppPath.RecordShowSplitViewPage, pathname);

  if (!isDefined(match)) {
    return null;
  }

  return {
    firstPanePathname: match.pathnameBase.slice(
      0,
      match.pathnameBase.lastIndexOf('/'),
    ),
    secondPanePathname: `/${match.params['*'] ?? ''}`,
  };
};
