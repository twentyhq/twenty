import { useContext } from 'react';

import { PaneContext } from '@/pane-page/contexts/PaneContext';
import { isInNarrowSplitViewPaneFamilySelector } from '@/pane-page/states/selectors/isInNarrowSplitViewPaneFamilySelector';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';

export const useIsInNarrowSplitViewPane = () => {
  const pane = useContext(PaneContext);

  return useAtomFamilySelectorValue(
    isInNarrowSplitViewPaneFamilySelector,
    pane?.panePosition ?? null,
  );
};
