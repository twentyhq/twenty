import { getChartDashboardFilterRules } from '@/side-panel/pages/page-layout/utils/getChartDashboardFilterRules';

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

describe('getChartDashboardFilterRules', () => {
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
      getChartDashboardFilterRules({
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
      getChartDashboardFilterRules({
        dateFilters,
        widgetId: 'pipeline-chart',
        fieldMetadataItems,
      }),
    ).toEqual([]);
  });
});
