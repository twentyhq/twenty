import { createPath, parsePath } from 'react-router-dom';
import { isDefined } from 'twenty-shared/utils';

import { type SplitViewRoute } from '@/object-record/record-split-view/types/SplitViewRoute';
import { matchRecordPagePath } from '@/object-record/utils/matchRecordPagePath';
import { getSplitViewPath } from '@/object-record/record-split-view/utils/getSplitViewPath';

export const getSplitViewSecondPaneCloseNavigation = ({
  paneLocations: { firstPaneLocation },
  splitViewHistoryState: { initialListPath },
}: SplitViewRoute) => {
  const closeToFirstPane = {
    path: createPath(firstPaneLocation),
    restoresList: false,
  };

  if (
    !isDefined(initialListPath) ||
    matchRecordPagePath(firstPaneLocation.pathname)?.type !== 'record'
  ) {
    return closeToFirstPane;
  }

  const { pathname = '', search = '', hash = '' } = parsePath(initialListPath);

  if (matchRecordPagePath(pathname)?.type !== 'list') {
    return closeToFirstPane;
  }

  const path = getSplitViewPath({
    firstPaneLocation: { pathname, search, hash },
    secondPaneLocation: firstPaneLocation,
  });

  return isDefined(path) ? { path, restoresList: true } : closeToFirstPane;
};
