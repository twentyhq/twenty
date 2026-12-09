import { isNonEmptyString } from '@sniptt/guards';
import { type Path } from 'react-router-dom';
import { isDefined } from 'twenty-shared/utils';

import { SPLIT_VIEW_SEARCH_PARAMETER_PREFIX } from '@/app/routing/split-view/constants/SplitViewSearchParameterPrefix';
import { SPLIT_VIEW_SECOND_PANE_URL_FRAGMENT_SEARCH_PARAMETER } from '@/app/routing/split-view/constants/SplitViewSecondPaneUrlFragmentSearchParameter';
import { SPLIT_VIEW_SECOND_PANE_SEARCH_PARAMETER_PREFIX } from '@/app/routing/split-view/constants/SplitViewSecondPaneSearchParameterPrefix';
import { type SplitViewPaneLocations } from '@/app/routing/split-view/types/SplitViewPaneLocations';
import { parseSplitViewPanePathnames } from '@/app/routing/split-view/utils/parseSplitViewPanePathnames';

const toSearch = (searchParams: URLSearchParams) => {
  const serializedSearchParams = searchParams.toString();

  return isNonEmptyString(serializedSearchParams)
    ? `?${serializedSearchParams}`
    : '';
};

export const parseSplitViewPaneLocationsFromPath = ({
  pathname,
  search,
  hash,
}: Path): SplitViewPaneLocations | null => {
  const panePathnames = parseSplitViewPanePathnames(pathname);

  if (!isDefined(panePathnames)) {
    return null;
  }

  const firstPaneSearchParams = new URLSearchParams();
  const secondPaneSearchParams = new URLSearchParams();

  const searchParams = new URLSearchParams(search);
  const secondPaneUrlFragment = searchParams.get(
    SPLIT_VIEW_SECOND_PANE_URL_FRAGMENT_SEARCH_PARAMETER,
  );

  for (const [key, value] of searchParams) {
    if (key.startsWith(SPLIT_VIEW_SECOND_PANE_SEARCH_PARAMETER_PREFIX)) {
      secondPaneSearchParams.append(
        key.slice(SPLIT_VIEW_SECOND_PANE_SEARCH_PARAMETER_PREFIX.length),
        value,
      );
      continue;
    }

    if (!key.startsWith(SPLIT_VIEW_SEARCH_PARAMETER_PREFIX)) {
      firstPaneSearchParams.append(key, value);
    }
  }

  return {
    firstPaneLocation: {
      pathname: panePathnames.first,
      search: toSearch(firstPaneSearchParams),
      hash,
    },
    secondPaneLocation: {
      pathname: panePathnames.second,
      search: toSearch(secondPaneSearchParams),
      hash: isNonEmptyString(secondPaneUrlFragment)
        ? `#${secondPaneUrlFragment}`
        : '',
    },
  };
};
