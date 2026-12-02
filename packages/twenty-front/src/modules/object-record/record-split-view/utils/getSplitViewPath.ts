import { createPath } from 'react-router-dom';
import { AppPath } from 'twenty-shared/types';
import { getAppPath, isDefined } from 'twenty-shared/utils';

import { SPLIT_VIEW_SECOND_PANE_SEARCH_PARAM_PREFIX } from '@/object-record/record-split-view/constants/SplitViewSecondPaneSearchParamPrefix';
import { type SplitViewPaneLocations } from '@/object-record/record-split-view/types/SplitViewPaneLocations';
import { matchRecordPagePath } from '@/object-record/utils/matchRecordPagePath';

const LEADING_SLASHES = /^\/+/;

export const getSplitViewPath = ({
  firstPaneLocation,
  secondPaneLocation,
}: SplitViewPaneLocations) => {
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
    if (!key.startsWith(SPLIT_VIEW_SECOND_PANE_SEARCH_PARAM_PREFIX)) {
      searchParams.append(key, value);
    }
  }

  for (const [key, value] of new URLSearchParams(secondPaneLocation.search)) {
    searchParams.append(
      `${SPLIT_VIEW_SECOND_PANE_SEARCH_PARAM_PREFIX}${key}`,
      value,
    );
  }

  return createPath({
    pathname,
    search: searchParams.toString(),
    hash: firstPaneLocation.hash,
  });
};
