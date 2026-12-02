import { isUndefined } from '@sniptt/guards';
import { useContext } from 'react';

import { SplitViewPaneContext } from '@/object-record/record-split-view/contexts/SplitViewPaneContext';
import { PageLayoutIdContext } from '@/page-layout/contexts/PageLayoutIdContext';
import { currentPageLayoutIdsSelector } from '@/page-layout/states/selectors/currentPageLayoutIdsSelector';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

export const usePageLayoutIdForCommands = () => {
  const pageLayoutId = useContext(PageLayoutIdContext);
  const pane = useContext(SplitViewPaneContext)?.pane ?? 'first';
  const currentPageLayoutIds = useAtomStateValue(currentPageLayoutIdsSelector);

  return isUndefined(pageLayoutId) ? currentPageLayoutIds[pane] : pageLayoutId;
};
