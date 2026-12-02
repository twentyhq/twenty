import { act, renderHook } from '@testing-library/react';
import { createStore, Provider } from 'jotai';
import { type PropsWithChildren } from 'react';

import { MAIN_CONTEXT_STORE_INSTANCE_ID } from '@/context-store/constants/MainContextStoreInstanceId';
import { SPLIT_VIEW_SECOND_PANE_INSTANCE_ID } from '@/object-record/record-split-view/constants/SplitViewSecondPaneInstanceId';
import { useChangePageLayoutDragSelection } from '@/page-layout/hooks/useChangePageLayoutDragSelection';
import { pageLayoutSelectedCellsComponentState } from '@/page-layout/states/pageLayoutSelectedCellsComponentState';
import { usePageLayoutSurfaceInstanceId } from '@/page-layout/hooks/usePageLayoutSurfaceInstanceId';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { PageLayoutRendererProvider } from '@/page-layout/components/PageLayoutRendererProvider';
import { useBasePageLayout } from '@/page-layout/hooks/useBasePageLayout';
import { useSavePageLayout } from '@/page-layout/hooks/useSavePageLayout';
import { useUpdatePageLayoutWidget } from '@/page-layout/hooks/useUpdatePageLayoutWidget';
import {
  makeTab,
  makeWidget,
} from '@/page-layout/testing/pageLayoutDraftFixtures';
import { usePageLayoutSidePanelTarget } from '@/side-panel/pages/page-layout/hooks/usePageLayoutSidePanelTarget';
import { LayoutRenderingProvider } from '@/ui/layout/contexts/LayoutRenderingContext';
import {
  type WorkspaceSurfaceContextValue,
  WorkspaceSurfaceContext,
} from '@/ui/layout/contexts/WorkspaceSurfaceContext';
import { PageLayoutType } from '~/generated-metadata/graphql';
import { MOCKED_DATE } from '~/testing/constants/MockedDate';

jest.mock('@/page-layout/hooks/useBasePageLayout');
jest.mock(
  '@/page-layout/widgets/record-table/components/RecordTableWidgetViewDraftsInitializationEffect',
  () => ({
    RecordTableWidgetViewDraftsInitializationEffect: () => null,
  }),
);
jest.mock('@/page-layout/hooks/useCreatePendingFieldsWidgetViews', () => ({
  useCreatePendingFieldsWidgetViews: () => ({
    createPendingFieldsWidgetViews: jest.fn(),
  }),
}));
jest.mock('@/page-layout/hooks/useCreatePendingRecordTableWidgetViews', () => ({
  useCreatePendingRecordTableWidgetViews: () => ({
    createPendingRecordTableWidgetViews: jest.fn(),
  }),
}));
jest.mock('@/object-metadata/hooks/useObjectMetadataItems', () => ({
  useObjectMetadataItems: () => ({ objectMetadataItems: [] }),
}));
const mockSave = jest
  .fn()
  .mockResolvedValue({ status: 'successful', response: {} });
jest.mock('@/page-layout/hooks/useUpdatePageLayoutWithTabsAndWidgets', () => ({
  useUpdatePageLayoutWithTabsAndWidgets: () => ({
    updatePageLayoutWithTabsAndWidgets: mockSave,
  }),
}));

const pageLayoutId = 'sales-dashboard';

beforeEach(() => {
  jest.mocked(useBasePageLayout).mockReturnValue({
    id: pageLayoutId,
    applicationId: 'application',
    createdAt: MOCKED_DATE,
    updatedAt: MOCKED_DATE,
    isFirstTabPinned: false,
    isSystemSideEffect: false,
    name: 'Sales',
    type: PageLayoutType.DASHBOARD,
    universalIdentifier: pageLayoutId,
    tabs: [makeTab('tab-1', [makeWidget('chart', 0)])],
  });
});

const getWrapper =
  ({
    store,
    surface,
  }: {
    store: ReturnType<typeof createStore>;
    surface: WorkspaceSurfaceContextValue;
  }) =>
  ({ children }: PropsWithChildren) => (
    <Provider store={store}>
      <WorkspaceSurfaceContext.Provider value={surface}>
        <LayoutRenderingProvider
          value={{
            layoutType: PageLayoutType.DASHBOARD,
            targetRecordIdentifier: {
              id: 'sales',
              targetObjectNameSingular: 'dashboard',
            },
          }}
        >
          <PageLayoutRendererProvider pageLayoutId={pageLayoutId}>
            {children}
          </PageLayoutRendererProvider>
        </LayoutRenderingProvider>
      </WorkspaceSurfaceContext.Provider>
    </Provider>
  );
it('saves edits made in a routed dashboard panel to the dashboard layout', async () => {
  const wrapper = getWrapper({
    store: createStore(),
    surface: {
      type: 'side-panel',
      instanceId: 'panel',
      ownsRouteLocation: true,
    },
  });
  const { result } = renderHook(
    () => ({
      ...useUpdatePageLayoutWidget(),
      ...useSavePageLayout(pageLayoutId),
      editorTarget: usePageLayoutSidePanelTarget(),
    }),
    { wrapper },
  );

  await act(async () => {
    result.current.updatePageLayoutWidget('chart', {
      title: 'Quarterly sales',
    });
    await result.current.savePageLayout();
  });

  expect(result.current.editorTarget).toMatchObject({
    pageLayoutId,
    tabListInstanceId: 'sales-dashboard-tab-list-panel',
  });
  expect(mockSave).toHaveBeenCalledWith(
    pageLayoutId,
    expect.objectContaining({
      tabs: [
        expect.objectContaining({
          widgets: [expect.objectContaining({ title: 'Quarterly sales' })],
        }),
      ],
    }),
  );
});

it('keeps grid selections independent when the two panes show the same layout', () => {
  const store = createStore();
  const renderGrid = (instanceId: string) =>
    renderHook(
      () => {
        const surfaceInstanceId = usePageLayoutSurfaceInstanceId();
        const pageLayoutSelectedCells = useAtomComponentStateValue(
          pageLayoutSelectedCellsComponentState,
          surfaceInstanceId,
        );
        return {
          pageLayoutSelectedCells,
          ...useChangePageLayoutDragSelection(),
        };
      },
      {
        wrapper: getWrapper({
          store,
          surface: {
            type: 'main',
            instanceId,
            ownsRouteLocation: instanceId === MAIN_CONTEXT_STORE_INSTANCE_ID,
          },
        }),
      },
    ).result;
  const firstPane = renderGrid(MAIN_CONTEXT_STORE_INSTANCE_ID);
  const secondPane = renderGrid(SPLIT_VIEW_SECOND_PANE_INSTANCE_ID);
  act(() => secondPane.current.changePageLayoutDragSelection('cell-0-0', true));
  expect(secondPane.current.pageLayoutSelectedCells).toEqual(
    new Set(['cell-0-0']),
  );
  expect(firstPane.current.pageLayoutSelectedCells.size).toBe(0);
});
