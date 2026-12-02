import { isNonEmptyString } from '@sniptt/guards';
import { createPath, generatePath, type Path } from 'react-router-dom';
import { isDefined } from 'twenty-shared/utils';

import { SPLIT_VIEW_ROUTE_PATHS } from '@/object-record/record-split-view/constants/SplitViewRoutePaths';
import { SPLIT_VIEW_SEARCH_PARAMETER_PREFIX } from '@/object-record/record-split-view/constants/SplitViewSearchParameterPrefix';
import { SPLIT_VIEW_SECOND_PANE_URL_FRAGMENT_SEARCH_PARAMETER } from '@/object-record/record-split-view/constants/SplitViewSecondPaneUrlFragmentSearchParameter';
import { SPLIT_VIEW_SECOND_PANE_SEARCH_PARAMETER_PREFIX } from '@/object-record/record-split-view/constants/SplitViewSecondPaneSearchParameterPrefix';
import { type SplitViewPaneLocations } from '@/object-record/record-split-view/types/SplitViewPaneLocations';
import { type SplitViewPanePage } from '@/object-record/record-split-view/types/SplitViewPanePage';
import { parseSplitViewPageFromPanePathname } from '@/object-record/record-split-view/utils/parseSplitViewPageFromPanePathname';

const LEADING_HASH = /^#/;
const LEADING_SLASHES = /^\/+/;

const buildSplitViewPathname = ({
  firstPaneRoute,
  secondPanePathnameWithoutLeadingSlashes,
}: {
  firstPaneRoute: SplitViewPanePage;
  secondPanePathnameWithoutLeadingSlashes: string;
}) => {
  if (firstPaneRoute.type === 'list') {
    return generatePath(SPLIT_VIEW_ROUTE_PATHS.list, {
      objectNamePlural: firstPaneRoute.objectNamePlural,
      '*': secondPanePathnameWithoutLeadingSlashes,
    });
  }
  return generatePath(SPLIT_VIEW_ROUTE_PATHS.record, {
    objectNameSingular: firstPaneRoute.objectNameSingular,
    objectRecordId: firstPaneRoute.objectRecordId,
    '*': secondPanePathnameWithoutLeadingSlashes,
  });
};

export const buildSplitViewPathFromPaneLocations = ({
  firstPaneLocation,
  secondPaneLocation,
}: SplitViewPaneLocations<Path>) => {
  const firstPaneRoute = parseSplitViewPageFromPanePathname(
    firstPaneLocation.pathname,
  );
  const secondPanePathnameWithoutLeadingSlashes =
    secondPaneLocation.pathname.replace(LEADING_SLASHES, '');

  if (
    !isDefined(firstPaneRoute) ||
    !isDefined(
      parseSplitViewPageFromPanePathname(
        `/${secondPanePathnameWithoutLeadingSlashes}`,
      ),
    )
  ) {
    return null;
  }

  const searchParams = new URLSearchParams();

  for (const [key, value] of new URLSearchParams(firstPaneLocation.search)) {
    if (!key.startsWith(SPLIT_VIEW_SEARCH_PARAMETER_PREFIX)) {
      searchParams.append(key, value);
    }
  }

  for (const [key, value] of new URLSearchParams(secondPaneLocation.search)) {
    searchParams.append(
      `${SPLIT_VIEW_SECOND_PANE_SEARCH_PARAMETER_PREFIX}${key}`,
      value,
    );
  }

  if (isNonEmptyString(secondPaneLocation.hash)) {
    searchParams.set(
      SPLIT_VIEW_SECOND_PANE_URL_FRAGMENT_SEARCH_PARAMETER,
      secondPaneLocation.hash.replace(LEADING_HASH, ''),
    );
  }

  return createPath({
    pathname: buildSplitViewPathname({
      firstPaneRoute,
      secondPanePathnameWithoutLeadingSlashes,
    }),
    search: searchParams.toString(),
    hash: firstPaneLocation.hash,
  });
};
