import { useLayoutEffect } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { splitViewSlidingPaneState } from '@/pane-page/states/splitViewSlidingPaneState';
import { type PanePosition } from '@/pane-page/types/PanePosition';
import { getSplitViewPaneWidth } from '@/pane-page/utils/getSplitViewPaneWidth';
import { isSidePanelClosingState } from '@/side-panel/states/isSidePanelClosingState';
import { isSidePanelOpenedState } from '@/side-panel/states/isSidePanelOpenedState';
import { useAtomState } from '@/ui/utilities/state/jotai/hooks/useAtomState';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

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

  // The pane keeps the width it had before sliding, so its page never reflows on the way out or back
  useLayoutEffect(() => {
    const isSidePanelMoving = isSidePanelOpened || isSidePanelClosing;

    if (isDefined(splitViewSlidingPane) && (!isSidePanelMoving || !isSplit)) {
      setSplitViewSlidingPane(null);

      return;
    }

    if (
      isDefined(pushedOutPanePosition) &&
      splitViewSlidingPane?.position !== pushedOutPanePosition &&
      panesWidth > 0
    ) {
      setSplitViewSlidingPane({
        position: pushedOutPanePosition,
        width: getSplitViewPaneWidth({
          panePosition: pushedOutPanePosition,
          panesWidth,
          firstPaneWidth,
        }),
      });
    }
  }, [
    firstPaneWidth,
    isSidePanelClosing,
    isSidePanelOpened,
    isSplit,
    panesWidth,
    pushedOutPanePosition,
    setSplitViewSlidingPane,
    splitViewSlidingPane,
  ]);

  return null;
};
