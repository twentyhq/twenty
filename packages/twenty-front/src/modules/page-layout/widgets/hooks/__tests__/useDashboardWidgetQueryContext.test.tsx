import { recordGroupIdsComponentState } from '@/object-record/record-group/states/recordGroupIdsComponentState';
import { recordIndexViewTypeState } from '@/object-record/record-index/states/recordIndexViewTypeState';
import { useDashboardWidgetQueryContext } from '@/page-layout/widgets/hooks/useDashboardWidgetQueryContext';
import { DashboardWidgetContext } from '@/page-layout/widgets/states/contexts/DashboardWidgetContext';
import { ViewComponentInstanceContext } from '@/views/states/contexts/ViewComponentInstanceContext';
import { renderHook } from '@testing-library/react';
import { createStore, Provider } from 'jotai';
import {
  ViewType,
  WidgetConfigurationType,
  WidgetType,
} from '~/generated-metadata/graphql';
import { createTestWidget } from '~/testing/mock-data/widget-configurations';

describe('useDashboardWidgetQueryContext', () => {
  it('leaves requests outside dashboard widgets alone', () => {
    const { result } = renderHook(() =>
      useDashboardWidgetQueryContext('records'),
    );

    expect(result.current).toBeUndefined();
  });

  it('reads the current view at request time without exposing identifiers', () => {
    const store = createStore();
    const view = { instanceId: 'private-view' };
    const widget = createTestWidget({
      type: WidgetType.RECORD_TABLE,
      configuration: {
        __typename: 'RecordTableConfiguration',
        configurationType: WidgetConfigurationType.RECORD_TABLE,
        viewId: view.instanceId,
      },
    });

    const { result } = renderHook(
      () => useDashboardWidgetQueryContext('records'),
      {
        wrapper: ({ children }) => (
          <Provider store={store}>
            <DashboardWidgetContext.Provider value={widget}>
              <ViewComponentInstanceContext.Provider value={view}>
                {children}
              </ViewComponentInstanceContext.Provider>
            </DashboardWidgetContext.Provider>
          </Provider>
        ),
      },
    );

    store.set(recordIndexViewTypeState.atomFamily(view), ViewType.LIST_WIDGET);
    store.set(recordGroupIdsComponentState.atomFamily(view), [
      'group-a',
      'group-b',
    ]);

    expect(result.current?.getDashboardWidgetAttributes()).toEqual({
      'widget.type': WidgetType.RECORD_TABLE,
      'widget.configuration': WidgetConfigurationType.RECORD_TABLE,
      'widget.query_kind': 'records',
      'widget.row': 0,
      'widget.column': 0,
      'widget.view_type': ViewType.LIST_WIDGET,
      'widget.configured_group_count': 2,
    });
  });
});
