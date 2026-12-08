import { filterDashboardDateFiltersBoundToWidgets } from '@/page-layout/dashboard-filters/utils/filterDashboardDateFiltersBoundToWidgets';
import { buildDefaultBarChartConfiguration } from '@/page-layout/utils/buildDefaultBarChartConfiguration';
import { WidgetConfigurationType } from '~/generated-metadata/graphql';

const makeDateFilter = (id: string, pageLayoutWidgetId: string) => ({
  id,
  label: id,
  icon: null,
  bindings: [{ pageLayoutWidgetId, fieldMetadataId: 'close-date' }],
  value: null,
});

describe('filterDashboardDateFiltersBoundToWidgets', () => {
  it('should keep the filters bound to a chart among the widgets', () => {
    const boundToPipelineChart = makeDateFilter(
      'reporting-period',
      'pipeline-chart',
    );

    expect(
      filterDashboardDateFiltersBoundToWidgets({
        dateFilters: [
          boundToPipelineChart,
          makeDateFilter('created-during', 'chart-on-another-tab'),
        ],
        widgets: [
          {
            id: 'pipeline-chart',
            configuration: buildDefaultBarChartConfiguration({}),
          },
        ],
      }),
    ).toEqual([boundToPipelineChart]);
  });

  it('should drop a filter whose widget is no longer a date filter chart', () => {
    expect(
      filterDashboardDateFiltersBoundToWidgets({
        dateFilters: [makeDateFilter('reporting-period', 'rich-text')],
        widgets: [
          {
            id: 'rich-text',
            configuration: {
              __typename: 'StandaloneRichTextConfiguration',
              configurationType: WidgetConfigurationType.STANDALONE_RICH_TEXT,
              body: {},
            },
          },
        ],
      }),
    ).toEqual([]);
  });
});
