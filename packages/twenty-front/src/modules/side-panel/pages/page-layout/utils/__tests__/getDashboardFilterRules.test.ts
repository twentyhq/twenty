import { getDashboardFilterRules } from '@/side-panel/pages/page-layout/utils/getDashboardFilterRules';

const makeDateFilter = ({
  id,
  bindings,
}: {
  id: string;
  bindings: {
    widgetId: string;
    fieldMetadataId: string;
    relationTargetFieldMetadataId?: string;
  }[];
}) => ({
  id,
  bindings: bindings.map(
    ({ widgetId, fieldMetadataId, relationTargetFieldMetadataId }) => ({
      id: `${id}-${widgetId}`,
      pageLayoutWidgetId: widgetId,
      fieldMetadataId,
      relationTargetFieldMetadataId,
    }),
  ),
});

const fieldMetadataItems = [
  { id: 'close-date', isActive: true },
  { id: 'created-at', isActive: true },
  { id: 'archived-date', isActive: false },
];

describe('getDashboardFilterRules', () => {
  it('lists the date filters bound to the widget with the field each one filters', () => {
    const filters = [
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
      getDashboardFilterRules({
        filters,
        widgetId: 'pipeline-chart',
        fieldMetadataItems,
      }),
    ).toEqual([
      {
        filterId: 'quarter',
        bindingField: {
          fieldMetadataId: 'close-date',
          relationTargetFieldMetadataId: null,
          subFieldName: null,
        },
      },
    ]);
  });

  it('leaves out filters bound to a missing or deactivated field, also through a relation', () => {
    const filters = [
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
      makeDateFilter({
        id: 'company-archived',
        bindings: [
          {
            widgetId: 'pipeline-chart',
            fieldMetadataId: 'close-date',
            relationTargetFieldMetadataId: 'archived-date',
          },
        ],
      }),
    ];

    expect(
      getDashboardFilterRules({
        filters,
        widgetId: 'pipeline-chart',
        fieldMetadataItems,
      }),
    ).toEqual([]);
  });
});
