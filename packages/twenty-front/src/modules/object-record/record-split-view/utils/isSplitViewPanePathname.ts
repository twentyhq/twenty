import { matchPath } from 'react-router-dom';
import { AppPath } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

export const isSplitViewPanePathname = (pathname: string) =>
  isDefined(matchPath(AppPath.RecordIndexPage, pathname)) ||
  isDefined(matchPath(AppPath.RecordShowPage, pathname));
