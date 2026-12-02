import { useExecuteTasksOnAnyLocationChange } from '@/app/hooks/useExecuteTasksOnAnyLocationChange';
import { currentPageLayoutPathnameState } from '@/page-layout/states/currentPageLayoutPathnameState';
import { recordStoreFamilySelector } from '@/object-record/record-store/states/selectors/recordStoreFamilySelector';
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
import { act, renderHook } from '@testing-library/react';
import { createStore, Provider as JotaiProvider } from 'jotai';
import { type ReactNode } from 'react';

const mockCloseAnyOpenDropdown = jest.fn();

jest.mock('@/ui/layout/dropdown/hooks/useCloseAnyOpenDropdown', () => ({
  useCloseAnyOpenDropdown: () => ({
    closeAnyOpenDropdown: mockCloseAnyOpenDropdown,
  }),
}));

const PAGE_LAYOUT_ID = 'test-page-layout-id';

const getWrapper =
  (store = createStore()) =>
  ({ children }: { children: ReactNode }) => (
    <JotaiProvider store={store}>{children}</JotaiProvider>
  );

describe('useExecuteTasksOnAnyLocationChange', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should reset page layout edit state when layout customization is inactive', () => {
    const store = createStore();
    const wrapper = getWrapper(store);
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

    store.set(currentPageLayoutPathnameState.atom, `/page/${PAGE_LAYOUT_ID}`);
    store.set(dashboardPageLayoutIdsInEditModeState.atom, [PAGE_LAYOUT_ID]);
    store.set(isLayoutCustomizationModeEnabledState.atom, false);

    const { result } = renderHook(() => useExecuteTasksOnAnyLocationChange(), {
      wrapper,
    });

    act(() => {
      result.current.executeTasksOnAnyLocationChange('/home');
    });

    expect(mockCloseAnyOpenDropdown).toHaveBeenCalledTimes(1);
    expect(store.get(currentPageLayoutPathnameState.atom)).toBe('/home');
    expect(store.get(draftState)).toEqual(
      toDraftPageLayout(persistedPageLayout),
    );
    expect(store.get(dashboardPageLayoutIdsInEditModeState.atom)).toEqual([]);
  });

  it('should not reset page layout edit state when layout customization is active', () => {
    const store = createStore();
    const wrapper = getWrapper(store);

    store.set(currentPageLayoutPathnameState.atom, `/page/${PAGE_LAYOUT_ID}`);
    store.set(dashboardPageLayoutIdsInEditModeState.atom, [PAGE_LAYOUT_ID]);
    store.set(isLayoutCustomizationModeEnabledState.atom, true);

    const { result } = renderHook(() => useExecuteTasksOnAnyLocationChange(), {
      wrapper,
    });

    act(() => {
      result.current.executeTasksOnAnyLocationChange('/home');
    });

    expect(mockCloseAnyOpenDropdown).toHaveBeenCalledTimes(1);
    expect(store.get(currentPageLayoutPathnameState.atom)).toBe('/home');
    expect(store.get(dashboardPageLayoutIdsInEditModeState.atom)).toEqual([
      PAGE_LAYOUT_ID,
    ]);
  });

  it('keeps a dashboard that moves between panes and clears departed dashboard edits', () => {
    const store = createStore();
    const dashboardIds = ['sales', 'support'];

    for (const recordId of dashboardIds) {
      store.set(
        recordStoreFamilySelector.selectorFamily({
          recordId,
          fieldName: 'pageLayoutId',
        }),
        `layout-${recordId}`,
      );
    }

    store.set(
      currentPageLayoutPathnameState.atom,
      '/object/dashboard/sales/split/object/dashboard/support',
    );
    store.set(dashboardPageLayoutIdsInEditModeState.atom, [
      'layout-sales',
      'layout-support',
      'layout-opened-from-index',
    ]);

    const { result } = renderHook(() => useExecuteTasksOnAnyLocationChange(), {
      wrapper: getWrapper(store),
    });

    act(() => {
      result.current.executeTasksOnAnyLocationChange(
        '/object/dashboard/support/split/objects/people',
      );
    });

    expect(store.get(dashboardPageLayoutIdsInEditModeState.atom)).toEqual([
      'layout-support',
    ]);
  });
});
