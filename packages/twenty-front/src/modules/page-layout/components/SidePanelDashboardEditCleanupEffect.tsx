import { useStore } from 'jotai';
import { useEffect, useState } from 'react';

import { sidePanelDashboardPageLayoutIdsSelector } from '@/page-layout/states/selectors/sidePanelDashboardPageLayoutIdsSelector';
import { resetDepartedPageLayouts } from '@/page-layout/utils/resetDepartedPageLayouts';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

export const SidePanelDashboardEditCleanupEffect = () => {
  const store = useStore();
  const sidePanelDashboardPageLayoutIds = useAtomStateValue(
    sidePanelDashboardPageLayoutIdsSelector,
  );
  const [previousLayoutIds, setPreviousLayoutIds] = useState(
    sidePanelDashboardPageLayoutIds,
  );

  useEffect(() => {
    if (previousLayoutIds === sidePanelDashboardPageLayoutIds) {
      return;
    }

    resetDepartedPageLayouts({ store, previousLayoutIds });
    setPreviousLayoutIds(sidePanelDashboardPageLayoutIds);
  }, [store, previousLayoutIds, sidePanelDashboardPageLayoutIds]);

  return null;
};
