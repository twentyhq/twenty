import { act, renderHook } from '@testing-library/react';
import { createStore, Provider } from 'jotai';
import { SidePanelPages } from 'twenty-shared/types';
import { IconDotsVertical } from 'twenty-ui/icon';

import { useExecuteTasksOnAnyLocationChange } from '@/app/hooks/useExecuteTasksOnAnyLocationChange';
import { recordStoreFamilyState } from '@/object-record/record-store/states/recordStoreFamilyState';
import { SidePanelDashboardEditCleanupEffect } from '@/page-layout/components/SidePanelDashboardEditCleanupEffect';
import { currentPageLayoutPathnameState } from '@/page-layout/states/currentPageLayoutPathnameState';
import { dashboardPageLayoutIdsInEditModeState } from '@/page-layout/states/dashboardPageLayoutIdsInEditModeState';
import { isSidePanelOpenedState } from '@/side-panel/states/isSidePanelOpenedState';
import { sidePanelNavigationStackState } from '@/side-panel/states/sidePanelNavigationStackState';
import { getWorkspaceSurfaceScopedComponentInstanceId } from '@/ui/layout/hooks/useWorkspaceSurfaceScopedComponentInstanceId';

const LAYOUT_ID = 'sales-layout';
const PANEL_ID = 'sales-panel';
const PANEL_LAYOUT_ID = getWorkspaceSurfaceScopedComponentInstanceId({
  componentInstanceId: LAYOUT_ID,
  surfaceType: 'side-panel',
  surfaceInstanceId: PANEL_ID,
});

const renderOpenDashboardPanel = (mainPathname: string) => {
  const store = createStore();
  store.set(currentPageLayoutPathnameState.atom, mainPathname);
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
  store.set(dashboardPageLayoutIdsInEditModeState.atom, [
    LAYOUT_ID,
    PANEL_LAYOUT_ID,
  ]);

  const { result } = renderHook(useExecuteTasksOnAnyLocationChange, {
    wrapper: ({ children }) => (
      <Provider store={store}>
        <SidePanelDashboardEditCleanupEffect />
        {children}
      </Provider>
    ),
  });

  return {
    store,
    navigateMain: result.current.executeTasksOnAnyLocationChange,
  };
};

describe('SidePanelDashboardEditCleanupEffect', () => {
  it('keeps a dashboard edit across main navigation and clears it when the panel closes', () => {
    const { store, navigateMain } =
      renderOpenDashboardPanel('/objects/companies');

    act(() => navigateMain('/objects/people'));
    expect(store.get(dashboardPageLayoutIdsInEditModeState.atom)).toEqual([
      LAYOUT_ID,
      PANEL_LAYOUT_ID,
    ]);

    act(() => store.set(isSidePanelOpenedState.atom, false));
    expect(store.get(dashboardPageLayoutIdsInEditModeState.atom)).toEqual([]);
  });

  it('only clears the panel copy on replacement when a main pane still contains the dashboard', () => {
    const { store } = renderOpenDashboardPanel(
      '/objects/people/split/object/dashboard/sales',
    );

    act(() =>
      store.set(sidePanelNavigationStackState.atom, [
        {
          page: SidePanelPages.CommandMenuDisplay,
          pageTitle: 'Actions',
          pageIcon: IconDotsVertical,
          pageId: 'actions-panel',
        },
      ]),
    );
    expect(store.get(dashboardPageLayoutIdsInEditModeState.atom)).toEqual([
      LAYOUT_ID,
    ]);
  });
});
