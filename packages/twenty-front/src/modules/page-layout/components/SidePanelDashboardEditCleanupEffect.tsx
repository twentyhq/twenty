import { useStore } from 'jotai';
import { useEffect, useState } from 'react';

import { sidePanelDashboardPageLayoutIdSelector } from '@/page-layout/states/selectors/sidePanelDashboardPageLayoutIdSelector';
import { resetDepartedPageLayouts } from '@/page-layout/utils/resetDepartedPageLayouts';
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
