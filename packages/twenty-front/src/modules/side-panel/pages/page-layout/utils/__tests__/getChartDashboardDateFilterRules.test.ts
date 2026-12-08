import { getChartDashboardDateFilterRules } from '@/side-panel/pages/page-layout/utils/getChartDashboardDateFilterRules';

const fieldMetadataItems = [
  { id: 'close-date', isActive: true },
  { id: 'archived-at', isActive: false },
];

describe('getChartDashboardDateFilterRules', () => {
  it('should list the filters connected to the chart with the field they filter', () => {
    expect(
      getChartDashboardDateFilterRules({
        dateFilters: [
          {
            id: 'reporting-period',
            bindings: [
              {
                pageLayoutWidgetId: 'team-chart',
                fieldMetadataId: 'created-at',
              },
              {
                pageLayoutWidgetId: 'pipeline-chart',
                fieldMetadataId: 'close-date',
              },
            ],
          },
          {
            id: 'created-during',
            bindings: [
              {
                pageLayoutWidgetId: 'team-chart',
                fieldMetadataId: 'created-at',
              },
            ],
          },
        ],
        widgetId: 'pipeline-chart',
        fieldMetadataItems,
      }),
    ).toEqual([
      { filterId: 'reporting-period', fieldMetadataId: 'close-date' },
    ]);
  });

  it('should skip a filter connected on a deactivated or deleted field', () => {
    expect(
      getChartDashboardDateFilterRules({
        dateFilters: [
          {
            id: 'archived-during',
            bindings: [
              {
                pageLayoutWidgetId: 'pipeline-chart',
                fieldMetadataId: 'archived-at',
              },
            ],
          },
          {
            id: 'deleted-during',
            bindings: [
              {
                pageLayoutWidgetId: 'pipeline-chart',
                fieldMetadataId: 'deleted-field',
              },
            ],
          },
        ],
        widgetId: 'pipeline-chart',
        fieldMetadataItems,
      }),
    ).toEqual([]);
  });
});
