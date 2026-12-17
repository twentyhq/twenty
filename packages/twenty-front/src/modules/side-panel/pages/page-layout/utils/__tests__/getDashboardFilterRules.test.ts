import { RelationType } from '~/generated-metadata/graphql';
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

const fieldMetadataItemByIdMap = new Map(
  [
    { id: 'close-date', isActive: true },
    { id: 'created-at', isActive: true },
    { id: 'archived-date', isActive: false },
    { id: 'company-created-at', isActive: true },
    {
      id: 'company',
      isActive: true,
      relation: {
        type: RelationType.MANY_TO_ONE,
        sourceFieldMetadata: { id: 'company', name: 'company' },
        targetFieldMetadata: { id: 'opportunities', name: 'opportunities' },
        sourceObjectMetadata: {
          id: 'opportunity-object-id',
          nameSingular: 'opportunity',
          namePlural: 'opportunities',
        },
        targetObjectMetadata: {
          id: 'company-object-id',
          nameSingular: 'company',
          namePlural: 'companies',
        },
      },
    },
  ].map((field) => [field.id, field]),
);

const opportunityFieldMetadataItems = [
  { id: 'close-date' },
  { id: 'created-at' },
  { id: 'archived-date' },
  { id: 'deleted-field' },
  { id: 'company' },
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
        fieldMetadataItems: opportunityFieldMetadataItems,
        fieldMetadataItemByIdMap,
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
            fieldMetadataId: 'company',
            relationTargetFieldMetadataId: 'archived-date',
          },
        ],
      }),
    ];

    expect(
      getDashboardFilterRules({
        filters,
        widgetId: 'pipeline-chart',
        fieldMetadataItems: opportunityFieldMetadataItems,
        fieldMetadataItemByIdMap,
      }),
    ).toEqual([]);
  });

  it('leaves out filters bound to a field of another object', () => {
    const filters = [
      makeDateFilter({
        id: 'company-period',
        bindings: [
          { widgetId: 'pipeline-chart', fieldMetadataId: 'company-created-at' },
        ],
      }),
    ];

    expect(
      getDashboardFilterRules({
        filters,
        widgetId: 'pipeline-chart',
        fieldMetadataItems: opportunityFieldMetadataItems,
        fieldMetadataItemByIdMap,
      }),
    ).toEqual([]);
  });

  it('lists a filter bound through a relation to a field of the related object', () => {
    const filters = [
      makeDateFilter({
        id: 'company-period',
        bindings: [
          {
            widgetId: 'pipeline-chart',
            fieldMetadataId: 'company',
            relationTargetFieldMetadataId: 'company-created-at',
          },
        ],
      }),
    ];

    expect(
      getDashboardFilterRules({
        filters,
        widgetId: 'pipeline-chart',
        fieldMetadataItems: opportunityFieldMetadataItems,
        fieldMetadataItemByIdMap,
      }),
    ).toEqual([
      {
        filterId: 'company-period',
        bindingField: {
          fieldMetadataId: 'company',
          relationTargetFieldMetadataId: 'company-created-at',
          subFieldName: null,
        },
      },
    ]);
  });
});
