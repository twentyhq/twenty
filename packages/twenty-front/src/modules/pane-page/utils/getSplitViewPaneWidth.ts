import { isDefined } from 'twenty-shared/utils';

import { SPLIT_VIEW_PANE_WIDTH_CONSTRAINTS } from '@/pane-page/constants/SplitViewPaneWidthConstraints';
import { type PanePosition } from '@/pane-page/types/PanePosition';

export const getSplitViewPaneWidth = ({
  panePosition,
  panesWidth,
  firstPaneWidth,
}: {
  panePosition: PanePosition;
  panesWidth: number;
  firstPaneWidth: number | null;
}) => {
  const { min } = SPLIT_VIEW_PANE_WIDTH_CONSTRAINTS;
  const requestedFirstPaneWidth = isDefined(firstPaneWidth)
    ? firstPaneWidth
    : panesWidth / 2;
  const displayedFirstPaneWidth = Math.max(
    min,
    Math.min(requestedFirstPaneWidth, panesWidth - min),
  );

  return panePosition === 'first'
    ? displayedFirstPaneWidth
    : panesWidth - displayedFirstPaneWidth;
};
