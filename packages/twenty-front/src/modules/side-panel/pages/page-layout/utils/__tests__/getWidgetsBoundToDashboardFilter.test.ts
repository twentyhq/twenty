import {
  makeTab,
  makeWidget,
} from '@/page-layout/testing/pageLayoutDraftFixtures';
import { type PageLayoutWidget } from '@/page-layout/types/PageLayoutWidget';
import { GRAPH_TYPE_INFORMATION } from '@/side-panel/pages/page-layout/constants/GraphTypeInformation';
import { GraphType } from '@/side-panel/pages/page-layout/types/GraphType';
import { getWidgetsBoundToDashboardFilter } from '@/side-panel/pages/page-layout/utils/getWidgetsBoundToDashboardFilter';
import { SidePanelPages } from 'twenty-shared/types';
import { IconTable } from 'twenty-ui/icon';
import { WidgetConfigurationType } from '~/generated-metadata/graphql';
import {
  TEST_BAR_CHART_CONFIGURATION,
  TEST_PIE_CHART_CONFIGURATION,
} from '~/testing/mock-data/widget-configurations';

const makeBoundWidget = ({
  id,
  configuration = TEST_BAR_CHART_CONFIGURATION,
  isActive = true,
}: {
  id: string;
  configuration?: PageLayoutWidget['configuration'];
  isActive?: boolean;
}): PageLayoutWidget => ({
  ...makeWidget(id, 0),
  configuration,
  isActive,
});

const filter = {
  bindings: [
    'revenue',
    'pipeline',
    'archived-chart',
    'notes',
    'deals-table',
    'hidden-tab-chart',
  ].map((widgetId) => ({
    id: `period-${widgetId}`,
    pageLayoutWidgetId: widgetId,
    fieldMetadataId: 'close-date',
  })),
};

describe('getWidgetsBoundToDashboardFilter', () => {
  it('lists the active bound charts and record tables of active tabs with their settings page', () => {
    expect(
      getWidgetsBoundToDashboardFilter({
        filter,
        tabs: [
          makeTab('overview', [
            makeBoundWidget({ id: 'revenue' }),
            makeBoundWidget({ id: 'unbound-chart' }),
            makeBoundWidget({ id: 'archived-chart', isActive: false }),
            makeWidget('notes', 1),
            makeBoundWidget({
              id: 'pipeline',
              configuration: TEST_PIE_CHART_CONFIGURATION,
            }),
            makeBoundWidget({
              id: 'deals-table',
              configuration: {
                __typename: 'RecordTableConfiguration',
                configurationType: WidgetConfigurationType.RECORD_TABLE,
                viewId: 'deals-view',
              },
            }),
          ]),
          makeTab(
            'hidden',
            [makeBoundWidget({ id: 'hidden-tab-chart' })],
            1,
            undefined,
            { isActive: false },
          ),
        ],
      }),
    ).toEqual([
      {
        id: 'revenue',
        title: 'revenue',
        tabId: 'overview',
        Icon: GRAPH_TYPE_INFORMATION[GraphType.VERTICAL_BAR].icon,
        sidePanelPage: SidePanelPages.DashboardChartSettings,
      },
      {
        id: 'pipeline',
        title: 'pipeline',
        tabId: 'overview',
        Icon: GRAPH_TYPE_INFORMATION[GraphType.PIE].icon,
        sidePanelPage: SidePanelPages.DashboardChartSettings,
      },
      {
        id: 'deals-table',
        title: 'deals-table',
        tabId: 'overview',
        Icon: IconTable,
        sidePanelPage: SidePanelPages.DashboardRecordTableSettings,
      },
    ]);
  });

  it('lists a new record table whose draft configuration has no typename', () => {
    expect(
      getWidgetsBoundToDashboardFilter({
        filter,
        tabs: [
          makeTab('overview', [
            makeBoundWidget({
              id: 'deals-table',
              configuration: {
                configurationType: WidgetConfigurationType.RECORD_TABLE,
                viewId: 'deals-view',
              },
            }),
          ]),
        ],
      }),
    ).toEqual([
      {
        id: 'deals-table',
        title: 'deals-table',
        tabId: 'overview',
        Icon: IconTable,
        sidePanelPage: SidePanelPages.DashboardRecordTableSettings,
      },
    ]);
  });
});
