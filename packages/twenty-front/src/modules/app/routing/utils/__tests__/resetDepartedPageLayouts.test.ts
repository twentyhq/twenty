import { createStore } from 'jotai';
import { SidePanelPages } from 'twenty-shared/types';
import { IconDotsVertical } from 'twenty-ui/icon';

import { updatePageLayoutsForPathname } from '@/app/routing/utils/updatePageLayoutsForPathname';
import { recordStoreFamilyState } from '@/object-record/record-store/states/recordStoreFamilyState';
import { resetDepartedPageLayouts } from '@/app/routing/utils/resetDepartedPageLayouts';
import { sidePanelDashboardPageLayoutIdSelector } from '@/side-panel/routing/states/sidePanelDashboardPageLayoutIdSelector';
import { currentWorkspacePathnameState } from '@/app/routing/states/currentWorkspacePathnameState';
import { dashboardPageLayoutIdsInEditModeState } from '@/page-layout/states/dashboardPageLayoutIdsInEditModeState';
import { isSidePanelOpenedState } from '@/side-panel/states/isSidePanelOpenedState';
import { sidePanelNavigationStackState } from '@/side-panel/states/sidePanelNavigationStackState';

const LAYOUT_ID = 'sales-layout';
const PANEL_ID = 'sales-panel';

const openDashboardPanel = (mainPathname: string) => {
  const store = createStore();
  store.set(currentWorkspacePathnameState.atom, mainPathname);
  store.set(recordStoreFamilyState.atomFamily('sales'), {
    __typename: 'Dashboard',
    id: 'sales',
    pageLayoutId: LAYOUT_ID,
  });
  store.set(isSidePanelOpenedState.atom, true);
  store.set(sidePanelNavigationStackState.atom, [
    {
      page: SidePanelPages.RoutedPage,
      pageTitle: 'Sales',
      pageIcon: IconDotsVertical,
      pageId: PANEL_ID,
      routedLocation: {
        key: 'sales',
        pathname: '/object/dashboard/sales',
        search: '',
        hash: '',
        state: null,
      },
    },
  ]);
  store.set(dashboardPageLayoutIdsInEditModeState.atom, [LAYOUT_ID]);

  return store;
};

describe('resetDepartedPageLayouts', () => {
  it('keeps a dashboard edit across main navigation and clears it when the panel closes', () => {
    const store = openDashboardPanel('/objects/companies');

    updatePageLayoutsForPathname({ store, pathname: '/objects/people' });
    expect(store.get(dashboardPageLayoutIdsInEditModeState.atom)).toEqual([
      LAYOUT_ID,
    ]);

    const previousLayoutId = store.get(
      sidePanelDashboardPageLayoutIdSelector.atom,
    );
    store.set(isSidePanelOpenedState.atom, false);
    resetDepartedPageLayouts({ store, previousLayoutIds: [previousLayoutId] });
    expect(store.get(dashboardPageLayoutIdsInEditModeState.atom)).toEqual([]);
  });

  it.each([
    {
      pathname: '/objects/people/split/object/dashboard/sales',
      retained: [LAYOUT_ID],
    },
    { pathname: '/objects/people', retained: [] },
  ])(
    'retains only visible dashboard edits when replacing the panel at $pathname',
    ({ pathname, retained }) => {
      const store = openDashboardPanel(pathname);

      const previousLayoutId = store.get(
        sidePanelDashboardPageLayoutIdSelector.atom,
      );
      store.set(sidePanelNavigationStackState.atom, [
        {
          page: SidePanelPages.CommandMenuDisplay,
          pageTitle: 'Actions',
          pageIcon: IconDotsVertical,
          pageId: 'actions-panel',
        },
      ]);
      resetDepartedPageLayouts({
        store,
        previousLayoutIds: [previousLayoutId],
      });
      expect(store.get(dashboardPageLayoutIdsInEditModeState.atom)).toEqual(
        retained,
      );
    },
  );
});
