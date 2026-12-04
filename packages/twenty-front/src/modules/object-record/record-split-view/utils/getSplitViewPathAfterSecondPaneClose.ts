import { createPath, parsePath, type Path } from 'react-router-dom';
import { isDefined } from 'twenty-shared/utils';

import { buildSplitViewPathFromPaneLocations } from '@/app/routing/split-view/utils/buildSplitViewPathFromPaneLocations';
import { parseSplitViewPageFromPanePathname } from '@/app/routing/split-view/utils/parseSplitViewPageFromPanePathname';

export const getSplitViewPathAfterSecondPaneClose = ({
  firstPaneLocation,
  firstPaneOriginListPath,
}: {
  firstPaneLocation: Path;
  firstPaneOriginListPath?: string;
}) => {
  const firstPanePath = createPath(firstPaneLocation);
  const firstPanePage = parseSplitViewPageFromPanePathname(
    firstPaneLocation.pathname,
  );

  if (firstPanePage?.type !== 'record' || !isDefined(firstPaneOriginListPath)) {
    return firstPanePath;
  }

  const {
    pathname = '',
    search = '',
    hash = '',
  } = parsePath(firstPaneOriginListPath);

  if (parseSplitViewPageFromPanePathname(pathname)?.type !== 'list') {
    return firstPanePath;
  }

  return (
    buildSplitViewPathFromPaneLocations({
      firstPaneLocation: { pathname, search, hash },
      secondPaneLocation: firstPaneLocation,
    }) ?? firstPanePath
  );
};
