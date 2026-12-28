import { useContext } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { PaneContext } from '@/pane-page/contexts/PaneContext';
import { isSplitViewOpenSelector } from '@/pane-page/states/selectors/isSplitViewOpenSelector';
import { type PanePosition } from '@/pane-page/types/PanePosition';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

export const useSplitViewPane = (sourcePanePosition?: PanePosition) => {
  const pane = useContext(PaneContext);
  const isSplitViewOpen = useAtomStateValue(isSplitViewOpenSelector);
  const panePosition = isSplitViewOpen
    ? (pane?.panePosition ?? sourcePanePosition ?? null)
    : null;

  return { panePosition, isInSplitView: isDefined(panePosition) };
};
