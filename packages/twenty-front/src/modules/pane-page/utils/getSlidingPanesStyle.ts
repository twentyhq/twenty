import { type CSSProperties } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { type PanePosition } from '@/pane-page/types/PanePosition';
import { type SplitViewSlidingPane } from '@/pane-page/types/SplitViewSlidingPane';

export const getSlidingPanesStyle = ({
  splitViewSlidingPane,
  pushedOutPanePosition,
}: {
  splitViewSlidingPane: SplitViewSlidingPane | null;
  pushedOutPanePosition: PanePosition | null;
}): CSSProperties | undefined => {
  if (!isDefined(splitViewSlidingPane)) {
    return undefined;
  }

  const { position, width } = splitViewSlidingPane;
  const offset = pushedOutPanePosition === position ? -width : 0;

  if (position === 'first') {
    return {
      gridTemplateColumns: `${width}px minmax(0, 1fr)`,
      marginInlineStart: offset,
    };
  }

  return {
    gridTemplateColumns: `minmax(0, 1fr) ${width}px`,
    marginInlineEnd: offset,
  };
};
