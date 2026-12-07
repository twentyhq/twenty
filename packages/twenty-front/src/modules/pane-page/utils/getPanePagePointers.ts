import { type PanePageIds } from '@/pane-page/types/PanePageIds';
import { type PanePagePointers } from '@/pane-page/types/PanePagePointers';
import { type PanePosition } from '@/pane-page/types/PanePosition';

export const getPanePagePointers = ({
  panePageIds,
  focusedPanePosition,
}: {
  panePageIds: PanePageIds;
  focusedPanePosition: PanePosition;
}): PanePagePointers => ({
  ...panePageIds,
  main: panePageIds[focusedPanePosition] ?? panePageIds.first,
});
