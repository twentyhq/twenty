import { updatePageLayoutsForPathname } from '@/app/routing/utils/updatePageLayoutsForPathname';
import { currentWorkspacePathnameState } from '@/app/routing/states/currentWorkspacePathnameState';
import { SidePanelPages } from 'twenty-shared/types';
import { IconSettings } from 'twenty-ui/icon';

import { sidePanelDashboardPageLayoutIdSelector } from '@/side-panel/routing/states/sidePanelDashboardPageLayoutIdSelector';
import { resetDepartedPageLayouts } from '@/app/routing/utils/resetDepartedPageLayouts';
import { recordStoreFamilyState } from '@/object-record/record-store/states/recordStoreFamilyState';
import { isSidePanelOpenedState } from '@/side-panel/states/isSidePanelOpenedState';
import { sidePanelNavigationStackState } from '@/side-panel/states/sidePanelNavigationStackState';
import { dashboardPageLayoutIdsInEditModeState } from '@/page-layout/states/dashboardPageLayoutIdsInEditModeState';
import { isLayoutCustomizationModeEnabledState } from '@/layout-customization/states/isLayoutCustomizationModeEnabledState';
import { pageLayoutDraftComponentState } from '@/page-layout/states/pageLayoutDraftComponentState';
import { pageLayoutPersistedComponentState } from '@/page-layout/states/pageLayoutPersistedComponentState';
import {
  makeDraft,
  makeTab,
} from '@/page-layout/testing/pageLayoutDraftFixtures';
import { type PageLayout } from '@/page-layout/types/PageLayout';
import { toDraftPageLayout } from '@/page-layout/utils/toDraftPageLayout';
import { createStore } from 'jotai';

const PAGE_LAYOUT_ID = 'test-page-layout-id';

describe('updatePageLayoutsForPathname', () => {
  it('should reset page layout edit state when layout customization is inactive', () => {
    const store = createStore();
    const persistedPageLayout: PageLayout = {
      ...makeDraft([makeTab('tab-1', []), makeTab('tab-2', [], 1)]),
      id: PAGE_LAYOUT_ID,
      applicationId: 'application-id',
      universalIdentifier: 'page-layout-universal-identifier',
      isSystemSideEffect: false,
      createdAt: '2024-01-01',
      updatedAt: '2024-01-01',
      deletedAt: null,
      isFirstTabPinned: false,
      defaultTabToFocusOnMobileAndSidePanelId: 'tab-1',
    };
    const draftState = pageLayoutDraftComponentState.atomFamily({
      instanceId: PAGE_LAYOUT_ID,
    });

    store.set(
      pageLayoutPersistedComponentState.atomFamily({
        instanceId: PAGE_LAYOUT_ID,
      }),
      persistedPageLayout,
    );
    store.set(draftState, {
      ...toDraftPageLayout(persistedPageLayout),
      isFirstTabPinned: true,
      defaultTabToFocusOnMobileAndSidePanelId: 'tab-2',
    });

    store.set(currentWorkspacePathnameState.atom, `/page/${PAGE_LAYOUT_ID}`);
    store.set(dashboardPageLayoutIdsInEditModeState.atom, [PAGE_LAYOUT_ID]);
    store.set(isLayoutCustomizationModeEnabledState.atom, false);

    updatePageLayoutsForPathname({ store, pathname: '/home' });

    expect(store.get(currentWorkspacePathnameState.atom)).toBe('/home');
    expect(store.get(draftState)).toEqual(
      toDraftPageLayout(persistedPageLayout),
    );
    expect(store.get(dashboardPageLayoutIdsInEditModeState.atom)).toEqual([]);
  });

  it('should not reset page layout edit state when layout customization is active', () => {
    const store = createStore();

    store.set(currentWorkspacePathnameState.atom, `/page/${PAGE_LAYOUT_ID}`);
    store.set(dashboardPageLayoutIdsInEditModeState.atom, [PAGE_LAYOUT_ID]);
    store.set(isLayoutCustomizationModeEnabledState.atom, true);

    updatePageLayoutsForPathname({ store, pathname: '/home' });

    expect(store.get(currentWorkspacePathnameState.atom)).toBe('/home');
    expect(store.get(dashboardPageLayoutIdsInEditModeState.atom)).toEqual([
      PAGE_LAYOUT_ID,
    ]);
  });

  it('retains a dashboard edit until the last pane or panel showing it leaves', () => {
    const store = createStore();
    store.set(recordStoreFamilyState.atomFamily('sales'), {
      id: 'sales',
      __typename: 'Dashboard',
      pageLayoutId: PAGE_LAYOUT_ID,
    });
    store.set(currentWorkspacePathnameState.atom, '/object/dashboard/sales');
    store.set(dashboardPageLayoutIdsInEditModeState.atom, [PAGE_LAYOUT_ID]);

    updatePageLayoutsForPathname({
      store,
      pathname: '/objects/people/split/object/dashboard/sales',
    });
    expect(store.get(dashboardPageLayoutIdsInEditModeState.atom)).toEqual([
      PAGE_LAYOUT_ID,
    ]);

    store.set(isSidePanelOpenedState.atom, true);
    store.set(sidePanelNavigationStackState.atom, [
      {
        page: SidePanelPages.RoutedPage,
        pageId: 'sales-panel',
        pageTitle: 'Sales',
        pageIcon: IconSettings,
        routedLocation: {
          pathname: '/object/dashboard/sales',
          search: '',
          hash: '',
          key: 'sales',
          state: null,
        },
      },
    ]);
    updatePageLayoutsForPathname({ store, pathname: '/objects/people' });
    expect(store.get(dashboardPageLayoutIdsInEditModeState.atom)).toEqual([
      PAGE_LAYOUT_ID,
    ]);

    const previousPanelLayoutId = store.get(
      sidePanelDashboardPageLayoutIdSelector.atom,
    );
    store.set(sidePanelNavigationStackState.atom, [
      {
        page: SidePanelPages.CommandMenuDisplay,
        pageId: 'actions',
        pageTitle: 'Actions',
        pageIcon: IconSettings,
      },
    ]);
    resetDepartedPageLayouts({
      store,
      previousLayoutIds: [previousPanelLayoutId],
    });
    expect(store.get(dashboardPageLayoutIdsInEditModeState.atom)).toEqual([]);
  });
});
