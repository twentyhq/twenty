import { useLayoutEffect } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { splitViewSlidingPaneState } from '@/pane-page/states/splitViewSlidingPaneState';
import { type PanePosition } from '@/pane-page/types/PanePosition';
import { getSplitViewPaneWidth } from '@/pane-page/utils/getSplitViewPaneWidth';
import { isSidePanelClosingState } from '@/side-panel/states/isSidePanelClosingState';
import { isSidePanelOpenedState } from '@/side-panel/states/isSidePanelOpenedState';
import { sidePanelSlideOffsetState } from '@/side-panel/states/sidePanelSlideOffsetState';
import { useAtomState } from '@/ui/utilities/state/jotai/hooks/useAtomState';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useSetAtomState } from '@/ui/utilities/state/jotai/hooks/useSetAtomState';

type SplitViewSlidingPaneEffectProps = {
  pushedOutPanePosition: PanePosition | null;
  isSplit: boolean;
  panesWidth: number;
  firstPaneWidth: number | null;
};

export const SplitViewSlidingPaneEffect = ({
  pushedOutPanePosition,
  isSplit,
  panesWidth,
  firstPaneWidth,
}: SplitViewSlidingPaneEffectProps) => {
  const isSidePanelOpened = useAtomStateValue(isSidePanelOpenedState);
  const isSidePanelClosing = useAtomStateValue(isSidePanelClosingState);
  const [splitViewSlidingPane, setSplitViewSlidingPane] = useAtomState(
    splitViewSlidingPaneState,
  );

  const setSidePanelSlideOffset = useSetAtomState(sidePanelSlideOffsetState);

  // The pane keeps the width it had before sliding, so its page never reflows on the way out or back
  useLayoutEffect(() => {
    const isSidePanelMoving = isSidePanelOpened || isSidePanelClosing;

    if (isDefined(splitViewSlidingPane) && (!isSidePanelMoving || !isSplit)) {
      setSplitViewSlidingPane(null);
      setSidePanelSlideOffset(0);

      return;
    }

    if (
      isDefined(pushedOutPanePosition) &&
      splitViewSlidingPane?.position !== pushedOutPanePosition &&
      panesWidth > 0
    ) {
      const width = getSplitViewPaneWidth({
        panePosition: pushedOutPanePosition,
        panesWidth,
        firstPaneWidth,
      });

      setSplitViewSlidingPane({ position: pushedOutPanePosition, width });
      setSidePanelSlideOffset(pushedOutPanePosition === 'second' ? width : 0);
    }
  }, [
    firstPaneWidth,
    isSidePanelClosing,
    isSidePanelOpened,
    isSplit,
    panesWidth,
    pushedOutPanePosition,
    setSidePanelSlideOffset,
    setSplitViewSlidingPane,
    splitViewSlidingPane,
  ]);

  return null;
};
