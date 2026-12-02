import { useStore } from 'jotai';

import { currentPageLayoutPathnameState } from '@/page-layout/states/currentPageLayoutPathnameState';
import { dashboardPageLayoutIdsInEditModeState } from '@/page-layout/states/dashboardPageLayoutIdsInEditModeState';
import { currentPageLayoutIdsSelector } from '@/page-layout/states/selectors/currentPageLayoutIdsSelector';
import { resetDepartedPageLayouts } from '@/page-layout/utils/resetDepartedPageLayouts';
import { useCloseAnyOpenDropdown } from '@/ui/layout/dropdown/hooks/useCloseAnyOpenDropdown';

export const useExecuteTasksOnAnyLocationChange = () => {
  const store = useStore();
  const { closeAnyOpenDropdown } = useCloseAnyOpenDropdown();

  const executeTasksOnAnyLocationChange = (nextPathname: string) => {
    closeAnyOpenDropdown();

    if (store.get(currentPageLayoutPathnameState.atom) === nextPathname) {
      return;
    }

    const previousLayoutIds = store.get(currentPageLayoutIdsSelector.atom);
    store.set(currentPageLayoutPathnameState.atom, nextPathname);

    resetDepartedPageLayouts({
      store,
      previousLayoutIds: [
        previousLayoutIds.first,
        previousLayoutIds.second,
        ...store.get(dashboardPageLayoutIdsInEditModeState.atom),
      ],
    });
  };

  return { executeTasksOnAnyLocationChange };
};
