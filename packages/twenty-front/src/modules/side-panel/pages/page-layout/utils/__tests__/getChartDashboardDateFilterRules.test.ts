import { getChartDashboardDateFilterRules } from '@/side-panel/pages/page-layout/utils/getChartDashboardDateFilterRules';

const makeDateFilter = ({
  id,
  bindings,
}: {
  id: string;
  bindings: { widgetId: string; fieldMetadataId: string }[];
}) => ({
  id,
  bindings: bindings.map(({ widgetId, fieldMetadataId }) => ({
    id: `${id}-${widgetId}`,
    pageLayoutWidgetId: widgetId,
    fieldMetadataId,
  })),
});

const fieldMetadataItems = [
  { id: 'close-date', isActive: true },
  { id: 'created-at', isActive: true },
  { id: 'archived-date', isActive: false },
];

describe('getChartDashboardDateFilterRules', () => {
  it('lists the date filters bound to the widget with the field each one filters', () => {
    const dateFilters = [
      makeDateFilter({
        id: 'quarter',
        bindings: [
          { widgetId: 'other-chart', fieldMetadataId: 'created-at' },
          { widgetId: 'pipeline-chart', fieldMetadataId: 'close-date' },
        ],
      }),
      makeDateFilter({
        id: 'team-period',
        bindings: [{ widgetId: 'other-chart', fieldMetadataId: 'close-date' }],
      }),
    ];

    expect(
      getChartDashboardDateFilterRules({
        dateFilters,
        widgetId: 'pipeline-chart',
        fieldMetadataItems,
      }),
    ).toEqual([{ filterId: 'quarter', fieldMetadataId: 'close-date' }]);
  });

  it('leaves out filters bound to a missing or deactivated field', () => {
    const dateFilters = [
      makeDateFilter({
        id: 'archived',
        bindings: [
          { widgetId: 'pipeline-chart', fieldMetadataId: 'archived-date' },
        ],
      }),
      makeDateFilter({
        id: 'deleted',
        bindings: [
          { widgetId: 'pipeline-chart', fieldMetadataId: 'deleted-field' },
        ],
      }),
    ];

    expect(
      getChartDashboardDateFilterRules({
        dateFilters,
        widgetId: 'pipeline-chart',
        fieldMetadataItems,
      }),
    ).toEqual([]);
  });
});
