import {
  makeTab,
  makeWidget,
} from '@/page-layout/testing/pageLayoutDraftFixtures';
import { type PageLayoutWidget } from '@/page-layout/types/PageLayoutWidget';
import { GraphType } from '@/side-panel/pages/page-layout/types/GraphType';
import { getChartWidgetsBoundToDashboardDateFilter } from '@/side-panel/pages/page-layout/utils/getChartWidgetsBoundToDashboardDateFilter';
import {
  TEST_BAR_CHART_CONFIGURATION,
  TEST_PIE_CHART_CONFIGURATION,
} from '~/testing/mock-data/widget-configurations';

const makeChartWidget = ({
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

const dateFilter = {
  bindings: [
    'revenue',
    'pipeline',
    'archived-chart',
    'notes',
    'hidden-tab-chart',
  ].map((widgetId) => ({
    id: `period-${widgetId}`,
    pageLayoutWidgetId: widgetId,
    fieldMetadataId: 'close-date',
  })),
};

describe('getChartWidgetsBoundToDashboardDateFilter', () => {
  it('lists the active bound charts of active tabs with their tab and graph type', () => {
    expect(
      getChartWidgetsBoundToDashboardDateFilter({
        dateFilter,
        tabs: [
          makeTab('overview', [
            makeChartWidget({ id: 'revenue' }),
            makeChartWidget({ id: 'unbound-chart' }),
            makeChartWidget({ id: 'archived-chart', isActive: false }),
            makeWidget('notes', 1),
            makeChartWidget({
              id: 'pipeline',
              configuration: TEST_PIE_CHART_CONFIGURATION,
            }),
          ]),
          makeTab(
            'hidden',
            [makeChartWidget({ id: 'hidden-tab-chart' })],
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
        graphType: GraphType.VERTICAL_BAR,
      },
      {
        id: 'pipeline',
        title: 'pipeline',
        tabId: 'overview',
        graphType: GraphType.PIE,
      },
    ]);
  });
});
