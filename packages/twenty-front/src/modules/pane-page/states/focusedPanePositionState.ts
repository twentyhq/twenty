import { type PanePosition } from '@/pane-page/types/PanePosition';
import { createAtomState } from '@/ui/utilities/state/jotai/utils/createAtomState';

// TODO(bosiraphael): write this and point main to the focused pane's page on pane focus once split view is mounted
export const focusedPanePositionState = createAtomState<PanePosition>({
  key: 'pane-page/focusedPanePositionState',
  defaultValue: 'first',
});
