import { isDefined } from 'twenty-shared/utils';

import { type PanePageIds } from '@/pane-page/types/PanePageIds';

export const shouldAnimatePaneNavigation = ({
  currentPanePageIds,
  destinationPanePageIds,
}: {
  currentPanePageIds: PanePageIds | undefined;
  destinationPanePageIds: PanePageIds;
}) => {
  if (!isDefined(currentPanePageIds)) {
    return false;
  }

  const isSameFirstPage =
    currentPanePageIds.first === destinationPanePageIds.first;
  const isSplitViewToggled =
    isDefined(currentPanePageIds.second) !==
    isDefined(destinationPanePageIds.second);
  const isSecondPageMovingToFirst =
    currentPanePageIds.second === destinationPanePageIds.first;

  return (isSameFirstPage && isSplitViewToggled) || isSecondPageMovingToFirst;
};
