import { pendingPanePageNavigationState } from '@/pane-page/states/pendingPanePageNavigationState';
import { createAtomSelector } from '@/ui/utilities/state/jotai/utils/createAtomSelector';

export const outgoingPaneLocationSelector = createAtomSelector({
  key: 'pane-page/outgoingPaneLocationSelector',
  get: ({ get }) => get(pendingPanePageNavigationState)?.outgoingLocation,
});
