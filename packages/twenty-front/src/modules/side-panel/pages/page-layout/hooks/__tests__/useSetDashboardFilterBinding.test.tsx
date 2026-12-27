import {
  PAGE_LAYOUT_TEST_INSTANCE_ID,
  PageLayoutTestWrapper,
} from '@/page-layout/hooks/__tests__/PageLayoutTestWrapper';
import { pageLayoutDraftComponentState } from '@/page-layout/states/pageLayoutDraftComponentState';
import { pageLayoutEditingWidgetIdComponentState } from '@/page-layout/states/pageLayoutEditingWidgetIdComponentState';
import {
  makeDraft,
  makeTab,
  makeWidget,
} from '@/page-layout/testing/pageLayoutDraftFixtures';
import { PageLayoutSidePanelTargetContext } from '@/side-panel/pages/page-layout/contexts/PageLayoutSidePanelTargetContext';
import { useSetDashboardFilterBinding } from '@/side-panel/pages/page-layout/hooks/useSetDashboardFilterBinding';
import { act, renderHook } from '@testing-library/react';
import { createStore } from 'jotai';
import { type ReactNode } from 'react';
import { PageLayoutFilterType } from '~/generated-metadata/graphql';

const makeDateFilter = (id: string) => ({
  id,
  type: PageLayoutFilterType.DATE,
  label: id,
  position: 0,
  bindings: ['pipeline-chart', 'revenue-chart'].map((widgetId) => ({
    id: `${id}-${widgetId}`,
    pageLayoutWidgetId: widgetId,
    fieldMetadataId: 'close-date',
  })),
});

const draftAtom = pageLayoutDraftComponentState.atomFamily({
  instanceId: PAGE_LAYOUT_TEST_INSTANCE_ID,
});

const renderEditingPipelineChart = () => {
  const store = createStore();

  store.set(draftAtom, {
    ...makeDraft([
      makeTab('tab-1', [
        makeWidget('pipeline-chart', 0),
        makeWidget('revenue-chart', 1),
      ]),
    ]),
    filters: [makeDateFilter('quarter'), makeDateFilter('period')],
  });
  store.set(
    pageLayoutEditingWidgetIdComponentState.atomFamily({
      instanceId: PAGE_LAYOUT_TEST_INSTANCE_ID,
    }),
    'pipeline-chart',
  );

  const { result } = renderHook(() => useSetDashboardFilterBinding(), {
    wrapper: ({ children }: { children: ReactNode }) => (
      <PageLayoutTestWrapper store={store}>
        <PageLayoutSidePanelTargetContext.Provider
          value={{
            pageLayoutId: PAGE_LAYOUT_TEST_INSTANCE_ID,
            targetRecordIdentifier: {
              targetObjectNameSingular: 'opportunity',
              id: 'record',
            },
          }}
        >
          {children}
        </PageLayoutSidePanelTargetContext.Provider>
      </PageLayoutTestWrapper>
    ),
  });

  const getBindings = () =>
    store
      .get(draftAtom)
      .filters?.map(({ id, bindings }) => [
        id,
        bindings.map(
          ({ pageLayoutWidgetId, fieldMetadataId }) =>
            `${pageLayoutWidgetId}:${fieldMetadataId}`,
        ),
      ]);

  return { result, getBindings };
};

const getWholeFieldBinding = (fieldMetadataId: string) => ({
  fieldMetadataId,
  relationTargetFieldMetadataId: null,
  subFieldName: null,
});

describe('useSetDashboardFilterBinding', () => {
  it("changes the field of the edited chart's binding only", () => {
    const { result, getBindings } = renderEditingPipelineChart();

    act(() => {
      result.current.setDashboardFilterBinding({
        filterId: 'quarter',
        bindingField: getWholeFieldBinding('created-at'),
      });
    });

    expect(getBindings()).toEqual([
      ['quarter', ['pipeline-chart:created-at', 'revenue-chart:close-date']],
      ['period', ['pipeline-chart:close-date', 'revenue-chart:close-date']],
    ]);
  });

  it('disconnects the edited chart and keeps the filter for other charts', () => {
    const { result, getBindings } = renderEditingPipelineChart();

    act(() => {
      result.current.setDashboardFilterBinding({
        filterId: 'quarter',
        bindingField: null,
      });
    });

    expect(getBindings()).toEqual([
      ['quarter', ['revenue-chart:close-date']],
      ['period', ['pipeline-chart:close-date', 'revenue-chart:close-date']],
    ]);
  });
});
