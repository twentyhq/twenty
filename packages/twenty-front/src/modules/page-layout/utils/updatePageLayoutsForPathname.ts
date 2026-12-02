import { type getDefaultStore } from 'jotai';

import { currentPageLayoutPathnameState } from '@/page-layout/states/currentPageLayoutPathnameState';
import { dashboardPageLayoutIdsInEditModeState } from '@/page-layout/states/dashboardPageLayoutIdsInEditModeState';
import { currentPageLayoutIdsSelector } from '@/page-layout/states/selectors/currentPageLayoutIdsSelector';
import { resetDepartedPageLayouts } from '@/page-layout/utils/resetDepartedPageLayouts';

export const updatePageLayoutsForPathname = ({
  store,
  pathname,
}: {
  store: ReturnType<typeof getDefaultStore>;
  pathname: string;
}) => {
  if (store.get(currentPageLayoutPathnameState.atom) === pathname) {
    return;
  }

  const previousLayoutIds = store.get(currentPageLayoutIdsSelector.atom);
  store.set(currentPageLayoutPathnameState.atom, pathname);

  resetDepartedPageLayouts({
    store,
    previousLayoutIds: [
      previousLayoutIds.first,
      previousLayoutIds.second,
      ...store.get(dashboardPageLayoutIdsInEditModeState.atom),
    ],
  });
};
