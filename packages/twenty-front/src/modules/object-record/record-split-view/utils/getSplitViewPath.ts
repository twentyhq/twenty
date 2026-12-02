import { isNonEmptyString } from '@sniptt/guards';
import { createPath, type Path } from 'react-router-dom';
import { AppPath } from 'twenty-shared/types';
import { getAppPath, isDefined } from 'twenty-shared/utils';

import { SPLIT_VIEW_SECOND_PANE_HASH_SEARCH_PARAM } from '@/object-record/record-split-view/constants/SplitViewSecondPaneHashSearchParam';
import { SPLIT_VIEW_SECOND_PANE_SEARCH_PARAM_PREFIX } from '@/object-record/record-split-view/constants/SplitViewSecondPaneSearchParamPrefix';
import { type SplitViewPaneLocations } from '@/object-record/record-split-view/types/SplitViewPaneLocations';
import { matchRecordPagePath } from '@/object-record/utils/matchRecordPagePath';

const LEADING_HASH = /^#/;
const LEADING_SLASHES = /^\/+/;

export const getSplitViewPath = ({
  firstPaneLocation,
  secondPaneLocation,
}: SplitViewPaneLocations<Path>) => {
  const firstPaneRoute = matchRecordPagePath(firstPaneLocation.pathname);
  const secondPaneSplat = secondPaneLocation.pathname.replace(
    LEADING_SLASHES,
    '',
  );

  if (
    !isDefined(firstPaneRoute) ||
    !isDefined(matchRecordPagePath(`/${secondPaneSplat}`))
  ) {
    return null;
  }

  const pathname =
    firstPaneRoute.type === 'list'
      ? getAppPath(AppPath.RecordIndexSplitViewPage, {
          objectNamePlural: firstPaneRoute.objectNamePlural,
          '*': secondPaneSplat,
        })
      : getAppPath(AppPath.RecordShowSplitViewPage, {
          objectNameSingular: firstPaneRoute.objectNameSingular,
          objectRecordId: firstPaneRoute.objectRecordId,
          '*': secondPaneSplat,
        });

  const searchParams = new URLSearchParams();

  for (const [key, value] of new URLSearchParams(firstPaneLocation.search)) {
    if (
      key !== SPLIT_VIEW_SECOND_PANE_HASH_SEARCH_PARAM &&
      !key.startsWith(SPLIT_VIEW_SECOND_PANE_SEARCH_PARAM_PREFIX)
    ) {
      searchParams.append(key, value);
    }
  }

  for (const [key, value] of new URLSearchParams(secondPaneLocation.search)) {
    searchParams.append(
      `${SPLIT_VIEW_SECOND_PANE_SEARCH_PARAM_PREFIX}${key}`,
      value,
    );
  }

  if (isNonEmptyString(secondPaneLocation.hash)) {
    searchParams.set(
      SPLIT_VIEW_SECOND_PANE_HASH_SEARCH_PARAM,
      secondPaneLocation.hash.replace(LEADING_HASH, ''),
    );
  }

  return createPath({
    pathname,
    search: searchParams.toString(),
    hash: firstPaneLocation.hash,
  });
};
