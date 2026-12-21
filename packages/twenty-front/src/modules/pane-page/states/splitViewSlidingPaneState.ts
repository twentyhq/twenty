import { type PanePosition } from '@/pane-page/types/PanePosition';
import { createAtomState } from '@/ui/utilities/state/jotai/utils/createAtomState';

export const splitViewSlidingPaneState = createAtomState<{
  position: PanePosition;
  width: number;
} | null>({
  key: 'pane-page/splitViewSlidingPaneState',
  defaultValue: null,
});
