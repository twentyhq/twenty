import { useContext } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { PaneContext } from '@/pane-page/contexts/PaneContext';
import { isSplitViewOpenSelector } from '@/pane-page/states/selectors/isSplitViewOpenSelector';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

export const useIsInSplitView = () => {
  const pane = useContext(PaneContext);
  const isSplitViewOpen = useAtomStateValue(isSplitViewOpenSelector);

  return isDefined(pane) && isSplitViewOpen;
};
