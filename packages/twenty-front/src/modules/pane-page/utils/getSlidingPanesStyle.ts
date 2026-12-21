import { type CSSProperties } from 'react';

import { type PanePosition } from '@/pane-page/types/PanePosition';

export const getSlidingPanesStyle = ({
  slidingPanePosition,
  slidingPaneWidth,
  isSlidingPaneOut,
}: {
  slidingPanePosition: PanePosition;
  slidingPaneWidth: number;
  isSlidingPaneOut: boolean;
}): CSSProperties => {
  const offset = isSlidingPaneOut ? -slidingPaneWidth : 0;

  if (slidingPanePosition === 'first') {
    return {
      gridTemplateColumns: `${slidingPaneWidth}px auto minmax(0, 1fr)`,
      marginInlineStart: offset,
    };
  }

  return {
    gridTemplateColumns: `minmax(0, 1fr) auto ${slidingPaneWidth}px`,
    marginInlineEnd: offset,
  };
};
