import { type PanePosition } from '@/pane-page/types/PanePosition';

export const getPushedOutPanePosition = ({
  isSplitViewDisplayed,
  isSidePanelOpened,
  focusedPanePosition,
}: {
  isSplitViewDisplayed: boolean;
  isSidePanelOpened: boolean;
  focusedPanePosition: PanePosition;
}): PanePosition | null => {
  if (!isSplitViewDisplayed || !isSidePanelOpened) {
    return null;
  }

  return focusedPanePosition === 'second' ? 'first' : 'second';
};
