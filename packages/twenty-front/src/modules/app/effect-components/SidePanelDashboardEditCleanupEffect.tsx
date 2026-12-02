import { useStore } from 'jotai';
import { useEffect, useState } from 'react';

import { sidePanelDashboardPageLayoutIdSelector } from '@/side-panel/routing/states/sidePanelDashboardPageLayoutIdSelector';
import { resetDepartedPageLayouts } from '@/app/routing/utils/resetDepartedPageLayouts';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

export const SidePanelDashboardEditCleanupEffect = () => {
  const store = useStore();
  const sidePanelDashboardPageLayoutId = useAtomStateValue(
    sidePanelDashboardPageLayoutIdSelector,
  );
  const [previousLayoutId, setPreviousLayoutId] = useState(
    sidePanelDashboardPageLayoutId,
  );

  useEffect(() => {
    if (previousLayoutId === sidePanelDashboardPageLayoutId) {
      return;
    }

    resetDepartedPageLayouts({ store, previousLayoutIds: [previousLayoutId] });
    setPreviousLayoutId(sidePanelDashboardPageLayoutId);
  }, [store, previousLayoutId, sidePanelDashboardPageLayoutId]);

  return null;
};
