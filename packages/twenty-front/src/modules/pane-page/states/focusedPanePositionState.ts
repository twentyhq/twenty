import { type PanePosition } from '@/pane-page/types/PanePosition';
import { createAtomState } from '@/ui/utilities/state/jotai/utils/createAtomState';

// TODO(bosiraphael): write this on pane focus once split view is mounted; nothing sets it for now
export const focusedPanePositionState = createAtomState<PanePosition>({
  key: 'pane-page/focusedPanePositionState',
  defaultValue: 'first',
});
