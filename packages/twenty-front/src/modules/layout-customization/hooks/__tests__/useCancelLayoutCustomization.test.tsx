import { MAIN_CONTEXT_STORE_INSTANCE_ID } from '@/context-store/constants/MainContextStoreInstanceId';
import { contextStoreCurrentPageTypeComponentState } from '@/context-store/states/contextStoreCurrentPageTypeComponentState';
import { contextStoreCurrentViewIdComponentState } from '@/context-store/states/contextStoreCurrentViewIdComponentState';
import { useCancelLayoutCustomization } from '@/layout-customization/hooks/useCancelLayoutCustomization';
import { activeCustomizationPageLayoutIdsState } from '@/layout-customization/states/activeCustomizationPageLayoutIdsState';
import { pageLayoutDraftComponentState } from '@/page-layout/states/pageLayoutDraftComponentState';
import { pageLayoutPersistedComponentState } from '@/page-layout/states/pageLayoutPersistedComponentState';
import {
  makeTab,
  makeWidget,
} from '@/page-layout/testing/pageLayoutDraftFixtures';
import { type PageLayout } from '@/page-layout/types/PageLayout';
import { viewFiltersAndSortsToRestoreState } from '@/views/view-draft/states/viewFiltersAndSortsToRestoreState';
import { act, renderHook } from '@testing-library/react';
import { createStore, Provider as JotaiProvider } from 'jotai';
import { type ReactNode } from 'react';
import { ContextStorePageType } from 'twenty-shared/types';
import { PageLayoutType, WidgetType } from '~/generated-metadata/graphql';

const mockExitLayoutCustomizationMode = jest.fn();

jest.mock(
  '@/layout-customization/hooks/useExitLayoutCustomizationMode',
  () => ({
    useExitLayoutCustomizationMode: () => ({
      exitLayoutCustomizationMode: mockExitLayoutCustomizationMode,
    }),
  }),
);

const mockIsAllViewsEnabled = jest.fn();

jest.mock('@/views/all-views/hooks/useIsAllViewsEnabled', () => ({
  useIsAllViewsEnabled: () => mockIsAllViewsEnabled(),
}));

const PAGE_LAYOUT_ID = 'page-layout-id';

const getWrapper =
  (store = createStore()) =>
  ({ children }: { children: ReactNode }) => (
    <JotaiProvider store={store}>{children}</JotaiProvider>
  );

describe('useCancelLayoutCustomization', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockIsAllViewsEnabled.mockReturnValue(false);
  });

  it.each([
    {
      isAllViewsEnabled: true,
      viewToRestore: { viewId: 'view-id', filtersAndSorts: undefined },
    },
    { isAllViewsEnabled: false, viewToRestore: null },
  ])(
    'restores the filters of the open list only with all views (enabled: $isAllViewsEnabled)',
    ({ isAllViewsEnabled, viewToRestore }) => {
      mockIsAllViewsEnabled.mockReturnValue(isAllViewsEnabled);
      const store = createStore();
      const instance = { instanceId: MAIN_CONTEXT_STORE_INSTANCE_ID };

      store.set(
        contextStoreCurrentPageTypeComponentState.atomFamily(instance),
        ContextStorePageType.Index,
      );
      store.set(
        contextStoreCurrentViewIdComponentState.atomFamily(instance),
        'view-id',
      );

      const { result } = renderHook(() => useCancelLayoutCustomization(), {
        wrapper: getWrapper(store),
      });

      act(() => {
        result.current.cancel();
      });

      expect(store.get(viewFiltersAndSortsToRestoreState.atom)).toEqual(
        viewToRestore,
      );
    },
  );

  it('restores the persisted order in the draft', () => {
    const store = createStore();
    const timelineWidget = {
      ...makeWidget('timeline', 0),
      type: WidgetType.TIMELINE,
    };
    const fieldsWidget = makeWidget('fields', 1);
    const persistedPageLayout = {
      id: PAGE_LAYOUT_ID,
      name: 'Record Page',
      type: PageLayoutType.RECORD_PAGE,
      objectMetadataId: 'object-metadata-id',
      tabs: [makeTab('vertical-list-tab', [timelineWidget, fieldsWidget])],
    } as PageLayout;

    store.set(activeCustomizationPageLayoutIdsState.atom, [PAGE_LAYOUT_ID]);
    store.set(
      pageLayoutPersistedComponentState.atomFamily({
        instanceId: PAGE_LAYOUT_ID,
      }),
      persistedPageLayout,
    );

    const { result } = renderHook(() => useCancelLayoutCustomization(), {
      wrapper: getWrapper(store),
    });

    act(() => {
      result.current.cancel();
    });

    expect(
      store
        .get(
          pageLayoutPersistedComponentState.atomFamily({
            instanceId: PAGE_LAYOUT_ID,
          }),
        )
        ?.tabs[0].widgets.map((widget) => widget.id),
    ).toEqual(['timeline', 'fields']);
    expect(
      store
        .get(
          pageLayoutDraftComponentState.atomFamily({
            instanceId: PAGE_LAYOUT_ID,
          }),
        )
        .tabs[0].widgets.map((widget) => widget.id),
    ).toEqual(['timeline', 'fields']);
    expect(mockExitLayoutCustomizationMode).toHaveBeenCalledTimes(1);
  });
});
