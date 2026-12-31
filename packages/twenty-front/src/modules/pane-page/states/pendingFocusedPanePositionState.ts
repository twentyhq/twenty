import { type PanePosition } from '@/pane-page/types/PanePosition';
import { createAtomState } from '@/ui/utilities/state/jotai/utils/createAtomState';

export const pendingFocusedPanePositionState =
  createAtomState<PanePosition | null>({
    key: 'pane-page/pendingFocusedPanePositionState',
    defaultValue: null,
  });
