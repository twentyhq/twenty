import { type PreparedPanePageNavigation } from '@/pane-page/types/PreparedPanePageNavigation';
import { createAtomState } from '@/ui/utilities/state/jotai/utils/createAtomState';

export const preparedPanePageNavigationState =
  createAtomState<PreparedPanePageNavigation | null>({
    key: 'pane-page/preparedPanePageNavigationState',
    defaultValue: null,
  });
