import { act, renderHook } from '@testing-library/react';
import { createStore, Provider } from 'jotai';
import { type ReactNode, useContext } from 'react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { OpenRecordIn } from 'twenty-shared/types';
import { assertIsDefinedOrThrow } from 'twenty-shared/utils';

import { MAIN_CONTEXT_STORE_INSTANCE_ID } from '@/context-store/constants/MainContextStoreInstanceId';
import { contextStoreRecordShowParentViewComponentState } from '@/context-store/states/contextStoreRecordShowParentViewComponentState';
import { ContextStoreComponentInstanceContext } from '@/context-store/states/contexts/ContextStoreComponentInstanceContext';
import { useOpenRecordFromIndexView } from '@/object-record/record-index/hooks/useOpenRecordFromIndexView';
import { SplitViewPaneProvider } from '@/object-record/record-split-view/components/SplitViewPaneProvider';
import { SPLIT_VIEW_SECOND_PANE_INSTANCE_ID } from '@/object-record/record-split-view/constants/SplitViewSecondPaneInstanceId';
import { SplitViewPaneContext } from '@/object-record/record-split-view/contexts/SplitViewPaneContext';
import { getSplitViewHistoryState } from '@/object-record/record-split-view/utils/getSplitViewHistoryState';
import { getSplitViewPaneLocations } from '@/object-record/record-split-view/utils/getSplitViewPaneLocations';
import { MemoryRouterAppNavigatorProvider } from '~/testing/components/MemoryRouterAppNavigatorProvider';

let mockOpenRecordIn: OpenRecordIn;

jest.mock('@/object-record/record-index/hooks/useResolveOpenRecordIn', () => ({
  useResolveOpenRecordIn: () => mockOpenRecordIn,
}));
jest.mock('@/object-record/record-index/contexts/RecordIndexContext', () => ({
  useRecordIndexContextOrThrow: () => ({
    objectNameSingular: 'person',
    objectMetadataItem: {
      id: 'person',
      nameSingular: 'person',
      namePlural: 'people',
    },
    recordIndexId: 'company-related-people',
  }),
}));
jest.mock('@/side-panel/hooks/useOpenRecordInSidePanel', () => ({
  useOpenRecordInSidePanel: () => ({ openRecordInSidePanel: jest.fn() }),
}));
jest.mock('@/side-panel/hooks/useCloseSidePanelMenu', () => ({
  useCloseSidePanelMenu: () => ({ closeSidePanelMenu: jest.fn() }),
}));

const SecondPane = ({ children }: { children: ReactNode }) => {
  const location = useLocation();
  const paneLocations = getSplitViewPaneLocations(location);
  assertIsDefinedOrThrow(paneLocations);

  return (
    <MemoryRouterAppNavigatorProvider>
      <SplitViewPaneProvider
        pane="second"
        splitView={{
          paneLocations,
          splitViewHistoryState: getSplitViewHistoryState(location.state),
        }}
        visibility={{
          hiddenPane: null,
          revealSecondPane: jest.fn(),
          togglePane: jest.fn(),
        }}
      >
        <ContextStoreComponentInstanceContext.Provider
          value={{ instanceId: SPLIT_VIEW_SECOND_PANE_INSTANCE_ID }}
        >
          {children}
        </ContextStoreComponentInstanceContext.Provider>
      </SplitViewPaneProvider>
    </MemoryRouterAppNavigatorProvider>
  );
};

it.each([OpenRecordIn.RECORD_PAGE, OpenRecordIn.SPLIT_VIEW])(
  'keeps pagination with each record when opening in %s and restoring the list',
  (openRecordIn) => {
    mockOpenRecordIn = openRecordIn;
    const store = createStore();
    const firstParentView =
      contextStoreRecordShowParentViewComponentState.atomFamily({
        instanceId: MAIN_CONTEXT_STORE_INSTANCE_ID,
      });
    const secondParentView =
      contextStoreRecordShowParentViewComponentState.atomFamily({
        instanceId: SPLIT_VIEW_SECOND_PANE_INSTANCE_ID,
      });
    const companiesParentView = {
      parentViewComponentId: 'companies-list',
      parentViewObjectNameSingular: 'company',
      parentViewFilters: [],
      parentViewFilterGroups: [],
      parentViewSorts: [],
    };
    store.set(secondParentView, companiesParentView);

    const initialPath =
      '/objects/companies/split/object/company/acme?viewId=customers';
    const { result } = renderHook(
      () => ({
        ...useOpenRecordFromIndexView(),
        pane: useContext(SplitViewPaneContext),
        location: useLocation(),
      }),
      {
        wrapper: ({ children }) => (
          <Provider store={store}>
            <MemoryRouter initialEntries={[initialPath]}>
              <SecondPane>{children}</SecondPane>
            </MemoryRouter>
          </Provider>
        ),
      },
    );

    act(() => result.current.openRecordFromIndexView({ recordId: 'jane' }));
    expect(result.current.location.pathname).toBe(
      '/object/company/acme/split/object/person/jane',
    );
    expect(store.get(firstParentView)).toEqual(companiesParentView);
    expect(store.get(secondParentView)?.parentViewComponentId).toBe(
      'company-related-people',
    );

    act(() => result.current.pane?.closeSecondPane());
    expect(
      result.current.location.pathname + result.current.location.search,
    ).toBe(initialPath);
    expect(store.get(secondParentView)).toEqual(companiesParentView);
  },
);
