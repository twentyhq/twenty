import { parsePath } from 'react-router-dom';
import { isDefined } from 'twenty-shared/utils';

import { type SplitViewPaneLocations } from '@/app/routing/split-view/types/SplitViewPaneLocations';
import { buildSplitViewPathFromPaneLocations } from '@/app/routing/split-view/utils/buildSplitViewPathFromPaneLocations';
import { parseSplitViewPageFromPanePathname } from '@/app/routing/split-view/utils/parseSplitViewPageFromPanePathname';

export const buildSplitViewPathRestoringInitialList = ({
  initialListPath,
  recordLocation,
}: {
  initialListPath?: string;
  recordLocation: SplitViewPaneLocations['firstPaneLocation'];
}) => {
  if (!isDefined(initialListPath)) {
    return undefined;
  }

  const { pathname = '', search = '', hash = '' } = parsePath(initialListPath);
  if (parseSplitViewPageFromPanePathname(pathname)?.type !== 'list') {
    return undefined;
  }

  return buildSplitViewPathFromPaneLocations({
    firstPaneLocation: { pathname, search, hash },
    secondPaneLocation: recordLocation,
  });
};
