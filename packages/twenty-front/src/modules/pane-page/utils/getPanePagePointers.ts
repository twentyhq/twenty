import { type PanePageInstanceIds } from '@/pane-page/types/PanePageInstanceIds';
import { type PanePagePointers } from '@/pane-page/types/PanePagePointers';
import { type PanePosition } from '@/pane-page/types/PanePosition';

export const getPanePagePointers = ({
  panePageInstanceIds,
  focusedPanePosition,
}: {
  panePageInstanceIds: PanePageInstanceIds;
  focusedPanePosition: PanePosition;
}): PanePagePointers => ({
  ...panePageInstanceIds,
  main: panePageInstanceIds[focusedPanePosition] ?? panePageInstanceIds.first,
});
