import { type getDefaultStore } from 'jotai';

import { currentWorkspacePathnameState } from '@/app/routing/states/currentWorkspacePathnameState';
import { dashboardPageLayoutIdsInEditModeState } from '@/page-layout/states/dashboardPageLayoutIdsInEditModeState';
import { currentPageLayoutIdsSelector } from '@/app/routing/states/currentPageLayoutIdsSelector';
import { resetDepartedPageLayouts } from '@/app/routing/utils/resetDepartedPageLayouts';

export const updatePageLayoutsForPathname = ({
  store,
  pathname,
}: {
  store: ReturnType<typeof getDefaultStore>;
  pathname: string;
}) => {
  if (store.get(currentWorkspacePathnameState.atom) === pathname) {
    return;
  }

  const previousLayoutIds = store.get(currentPageLayoutIdsSelector.atom);
  store.set(currentWorkspacePathnameState.atom, pathname);

  resetDepartedPageLayouts({
    store,
    previousLayoutIds: [
      previousLayoutIds.first,
      previousLayoutIds.second,
      ...store.get(dashboardPageLayoutIdsInEditModeState.atom),
    ],
  });
};
