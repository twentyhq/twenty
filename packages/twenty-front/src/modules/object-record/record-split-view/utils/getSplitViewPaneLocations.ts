import { type Path } from 'react-router-dom';
import { isDefined } from 'twenty-shared/utils';

import { SPLIT_VIEW_SECOND_PANE_SEARCH_PARAM_PREFIX } from '@/object-record/record-split-view/constants/SplitViewSecondPaneSearchParamPrefix';
import { type SplitViewPaneLocations } from '@/object-record/record-split-view/types/SplitViewPaneLocations';
import { getSplitViewPanePathnames } from '@/object-record/record-split-view/utils/getSplitViewPanePathnames';
import { matchRecordPagePath } from '@/object-record/utils/matchRecordPagePath';

const toSearch = (searchParams: URLSearchParams) => {
  const serializedSearchParams = searchParams.toString();

  return serializedSearchParams === '' ? '' : `?${serializedSearchParams}`;
};

export const getSplitViewPaneLocations = ({
  pathname,
  search,
  hash,
}: Path): SplitViewPaneLocations | null => {
  const pathnames = getSplitViewPanePathnames(pathname);

  if (
    !isDefined(pathnames) ||
    !isDefined(matchRecordPagePath(pathnames.secondPanePathname))
  ) {
    return null;
  }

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
      pathname: pathnames.firstPanePathname,
      search: toSearch(firstPaneSearchParams),
      hash,
    },
    secondPaneLocation: {
      pathname: pathnames.secondPanePathname,
      search: toSearch(secondPaneSearchParams),
      hash: '',
    },
  };
};
