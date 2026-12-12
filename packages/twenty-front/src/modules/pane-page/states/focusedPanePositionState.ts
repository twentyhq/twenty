import { type PanePosition } from '@/pane-page/types/PanePosition';
import { createAtomState } from '@/ui/utilities/state/jotai/utils/createAtomState';

export const focusedPanePositionState = createAtomState<PanePosition>({
  key: 'pane-page/focusedPanePositionState',
  defaultValue: 'first',
});
