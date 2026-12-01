import { matchPath } from 'react-router-dom';
import { AppPath } from 'twenty-shared/types';
import { getAppPath, isDefined } from 'twenty-shared/utils';

import { SPLIT_VIEW_SECOND_PANE_SEARCH_PARAM_PREFIX } from '@/object-record/record-split-view/constants/SplitViewSecondPaneSearchParamPrefix';
import { type SplitViewPaneLocations } from '@/object-record/record-split-view/types/SplitViewPaneLocations';

const getSplitViewPathname = ({
  firstPanePathname,
  secondPanePathname,
}: {
  firstPanePathname: string;
  secondPanePathname: string;
}) => {
  const secondPaneSplat = secondPanePathname.replace(/^\/+/, '');

  const recordIndexMatch = matchPath(
    AppPath.RecordIndexPage,
    firstPanePathname,
  );

  if (isDefined(recordIndexMatch?.params.objectNamePlural)) {
    return getAppPath(AppPath.RecordIndexSplitViewPage, {
      objectNamePlural: recordIndexMatch.params.objectNamePlural,
      '*': secondPaneSplat,
    });
  }

  const recordShowMatch = matchPath(AppPath.RecordShowPage, firstPanePathname);

  if (
    isDefined(recordShowMatch?.params.objectNameSingular) &&
    isDefined(recordShowMatch.params.objectRecordId)
  ) {
    return getAppPath(AppPath.RecordShowSplitViewPage, {
      objectNameSingular: recordShowMatch.params.objectNameSingular,
      objectRecordId: recordShowMatch.params.objectRecordId,
      '*': secondPaneSplat,
    });
  }

  return null;
};

export const getSplitViewPath = ({
  firstPaneLocation,
  secondPaneLocation,
}: SplitViewPaneLocations) => {
  const splitViewPathname = getSplitViewPathname({
    firstPanePathname: firstPaneLocation.pathname,
    secondPanePathname: secondPaneLocation.pathname,
  });

  if (!isDefined(splitViewPathname)) {
    return null;
  }

  const searchParams = new URLSearchParams(firstPaneLocation.search);

  for (const [key, value] of new URLSearchParams(secondPaneLocation.search)) {
    searchParams.append(
      `${SPLIT_VIEW_SECOND_PANE_SEARCH_PARAM_PREFIX}${key}`,
      value,
    );
  }

  const serializedSearchParams = searchParams.toString();

  return `${splitViewPathname}${serializedSearchParams === '' ? '' : `?${serializedSearchParams}`}${firstPaneLocation.hash}`;
};
