import { type PendingPanePageNavigation } from '@/pane-page/types/PendingPanePageNavigation';
import { createAtomState } from '@/ui/utilities/state/jotai/utils/createAtomState';

export const pendingPanePageNavigationState =
  createAtomState<PendingPanePageNavigation | null>({
    key: 'pane-page/pendingPanePageNavigationState',
    defaultValue: null,
  });
