import { type Location, matchPath } from 'react-router-dom';
import { AppPath } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { SPLIT_VIEW_SECOND_PANE_SEARCH_PARAM_PREFIX } from '@/object-record/record-split-view/constants/SplitViewSecondPaneSearchParamPrefix';
import { type SplitViewPaneLocations } from '@/object-record/record-split-view/types/SplitViewPaneLocations';
import { isSplitViewPanePathname } from '@/object-record/record-split-view/utils/isSplitViewPanePathname';

const toSearch = (searchParams: URLSearchParams) => {
  const serializedSearchParams = searchParams.toString();

  return serializedSearchParams === '' ? '' : `?${serializedSearchParams}`;
};

export const getSplitViewPaneLocations = ({
  pathname,
  search,
  hash,
}: Pick<
  Location,
  'pathname' | 'search' | 'hash'
>): SplitViewPaneLocations | null => {
  const splitViewMatch =
    matchPath(AppPath.RecordIndexSplitViewPage, pathname) ??
    matchPath(AppPath.RecordShowSplitViewPage, pathname);

  if (!isDefined(splitViewMatch)) {
    return null;
  }

  const secondPanePathname = `/${splitViewMatch.params['*'] ?? ''}`;

  if (!isSplitViewPanePathname(secondPanePathname)) {
    return null;
  }

  const firstPanePathname = splitViewMatch.pathnameBase.slice(
    0,
    splitViewMatch.pathnameBase.lastIndexOf('/'),
  );

  const firstPaneSearchParams = new URLSearchParams();
  const secondPaneSearchParams = new URLSearchParams();

  for (const [key, value] of new URLSearchParams(search)) {
    if (key.startsWith(SPLIT_VIEW_SECOND_PANE_SEARCH_PARAM_PREFIX)) {
      secondPaneSearchParams.append(
        key.slice(SPLIT_VIEW_SECOND_PANE_SEARCH_PARAM_PREFIX.length),
        value,
      );
    } else {
      firstPaneSearchParams.append(key, value);
    }
  }

  return {
    firstPaneLocation: {
      pathname: firstPanePathname,
      search: toSearch(firstPaneSearchParams),
      hash,
    },
    secondPaneLocation: {
      pathname: secondPanePathname,
      search: toSearch(secondPaneSearchParams),
      hash: '',
    },
  };
};
