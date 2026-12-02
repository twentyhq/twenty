import { isNonEmptyString } from '@sniptt/guards';
import { createPath, type Path } from 'react-router-dom';
import { AppPath } from 'twenty-shared/types';
import { getAppPath, isDefined } from 'twenty-shared/utils';

import { SPLIT_VIEW_SECOND_PANE_URL_FRAGMENT_SEARCH_PARAMETER } from '@/object-record/record-split-view/constants/SplitViewSecondPaneUrlFragmentSearchParameter';
import { SPLIT_VIEW_SECOND_PANE_SEARCH_PARAMETER_PREFIX } from '@/object-record/record-split-view/constants/SplitViewSecondPaneSearchParameterPrefix';
import { type SplitViewPaneLocations } from '@/object-record/record-split-view/types/SplitViewPaneLocations';
import { type SplitViewPaneRecordPage } from '@/object-record/record-split-view/types/SplitViewPaneRecordPage';
import { parseSplitViewListOrRecordPageFromPathname } from '@/object-record/record-split-view/utils/parseSplitViewListOrRecordPageFromPathname';

const LEADING_HASH = /^#/;
const LEADING_SLASHES = /^\/+/;

const computeSplitViewPathname = ({
  firstPaneRoute,
  secondPanePathnameWithoutLeadingSlashes,
}: {
  firstPaneRoute: SplitViewPaneRecordPage;
  secondPanePathnameWithoutLeadingSlashes: string;
}) => {
  if (firstPaneRoute.type === 'list') {
    return getAppPath(AppPath.RecordIndexSplitViewPage, {
      objectNamePlural: firstPaneRoute.objectNamePlural,
      '*': secondPanePathnameWithoutLeadingSlashes,
    });
  }
  return getAppPath(AppPath.RecordShowSplitViewPage, {
    objectNameSingular: firstPaneRoute.objectNameSingular,
    objectRecordId: firstPaneRoute.objectRecordId,
    '*': secondPanePathnameWithoutLeadingSlashes,
  });
};

export const buildSplitViewPathFromPaneLocations = ({
  firstPaneLocation,
  secondPaneLocation,
}: SplitViewPaneLocations<Path>) => {
  const firstPaneRoute = parseSplitViewListOrRecordPageFromPathname(
    firstPaneLocation.pathname,
  );
  const secondPanePathnameWithoutLeadingSlashes =
    secondPaneLocation.pathname.replace(LEADING_SLASHES, '');

  if (
    !isDefined(firstPaneRoute) ||
    !isDefined(
      parseSplitViewListOrRecordPageFromPathname(
        `/${secondPanePathnameWithoutLeadingSlashes}`,
      ),
    )
  ) {
    return null;
  }

  const searchParams = new URLSearchParams();

  for (const [key, value] of new URLSearchParams(firstPaneLocation.search)) {
    if (
      key !== SPLIT_VIEW_SECOND_PANE_URL_FRAGMENT_SEARCH_PARAMETER &&
      !key.startsWith(SPLIT_VIEW_SECOND_PANE_SEARCH_PARAMETER_PREFIX)
    ) {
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
    pathname: computeSplitViewPathname({
      firstPaneRoute,
      secondPanePathnameWithoutLeadingSlashes,
    }),
    search: searchParams.toString(),
    hash: firstPaneLocation.hash,
  });
};
