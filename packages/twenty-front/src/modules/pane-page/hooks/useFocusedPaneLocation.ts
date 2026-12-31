import { useLocation } from 'react-router-dom';

import { focusedPanePositionState } from '@/pane-page/states/focusedPanePositionState';
import { getPaneLocation } from '@/pane-page/utils/getPaneLocation';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

export const useFocusedPaneLocation = () => {
  const location = useLocation();
  const focusedPanePosition = useAtomStateValue(focusedPanePositionState);

  return getPaneLocation({ location, panePosition: focusedPanePosition });
};
