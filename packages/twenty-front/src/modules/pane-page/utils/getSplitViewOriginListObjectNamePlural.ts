import { matchPath } from 'react-router-dom';
import { isDefined } from 'twenty-shared/utils';

import { SPLIT_VIEW_ROUTE_PATHS } from '@/app/routing/split-view/constants/SplitViewRoutePaths';
import { type PanePageHistory } from '@/pane-page/types/PanePageHistory';

export const getSplitViewOriginListObjectNamePlural = ({
  entries,
  currentEntryIndex,
}: PanePageHistory) => {
  for (let entryIndex = currentEntryIndex; entryIndex >= 0; entryIndex--) {
    const entry = entries[entryIndex];

    if (!isDefined(entry?.panePageIds.second)) {
      break;
    }

    const listMatch = matchPath(SPLIT_VIEW_ROUTE_PATHS.list, entry.pathname);

    if (isDefined(listMatch)) {
      return listMatch.params.objectNamePlural;
    }

    const previousPanePageIds = entries[entryIndex - 1]?.panePageIds;
    const isContinuingSplitView =
      entry.panePageIds.first === previousPanePageIds?.second ||
      entry.panePageIds.first === previousPanePageIds?.first ||
      entry.panePageIds.second === previousPanePageIds?.second;

    if (!isContinuingSplitView) {
      break;
    }
  }

  return undefined;
};
