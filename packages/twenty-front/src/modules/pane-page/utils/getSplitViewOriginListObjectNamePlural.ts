import { AppPath } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { type ResolvedPaneRoutes } from '@/app/routing/split-view/types/ResolvedPaneRoutes';
import { type PanePageHistoryEntry } from '@/pane-page/types/PanePageHistoryEntry';
import { type PanePageIds } from '@/pane-page/types/PanePageIds';

export const getSplitViewOriginListObjectNamePlural = ({
  paneRoutes,
  panePageIds,
  currentPanePageHistoryEntry,
}: {
  paneRoutes: ResolvedPaneRoutes;
  panePageIds?: PanePageIds;
  currentPanePageHistoryEntry?: Pick<
    PanePageHistoryEntry,
    'panePageIds' | 'splitViewOriginListObjectNamePlural'
  >;
}) => {
  if (paneRoutes.type !== 'split') {
    return undefined;
  }

  if (paneRoutes.first.routePath === AppPath.RecordIndexPage) {
    return paneRoutes.first.params.objectNamePlural;
  }

  const previousPanePageIds = currentPanePageHistoryEntry?.panePageIds;

  if (!isDefined(panePageIds) || !isDefined(previousPanePageIds?.second)) {
    return undefined;
  }

  const isContinuingSplitView =
    panePageIds.first === previousPanePageIds.second ||
    panePageIds.first === previousPanePageIds.first ||
    panePageIds.second === previousPanePageIds.second;

  return isContinuingSplitView
    ? currentPanePageHistoryEntry?.splitViewOriginListObjectNamePlural
    : undefined;
};
