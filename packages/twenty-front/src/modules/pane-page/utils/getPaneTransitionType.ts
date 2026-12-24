import { isDefined } from 'twenty-shared/utils';

import { type PanePageIds } from '@/pane-page/types/PanePageIds';

export const getPaneTransitionType = ({
  currentPanePageIds,
  destinationPanePageIds,
}: {
  currentPanePageIds: PanePageIds | undefined;
  destinationPanePageIds: PanePageIds | undefined;
}) => {
  if (!isDefined(currentPanePageIds) || !isDefined(destinationPanePageIds)) {
    return null;
  }

  const isSecondPageMovingToFirst =
    currentPanePageIds.second === destinationPanePageIds.first;

  if (isSecondPageMovingToFirst) {
    return 'promote';
  }

  const isFirstPageMovingToSecond =
    currentPanePageIds.first === destinationPanePageIds.second;

  if (isFirstPageMovingToSecond) {
    return 'restore';
  }

  const isSameFirstPage =
    currentPanePageIds.first === destinationPanePageIds.first;
  const isSplitViewToggled =
    isDefined(currentPanePageIds.second) !==
    isDefined(destinationPanePageIds.second);

  return isSameFirstPage && isSplitViewToggled ? 'toggle' : null;
};
