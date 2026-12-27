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

const OPPORTUNITY_ID = 'opportunity-object-id';
const COMPANY_ID = 'company-object-id';

const fieldMetadataItemByIdMap = new Map(
  [
    { id: 'close-date', objectMetadataId: OPPORTUNITY_ID, isActive: true },
    { id: 'created-at', objectMetadataId: OPPORTUNITY_ID, isActive: true },
    { id: 'archived-date', objectMetadataId: OPPORTUNITY_ID, isActive: false },
    { id: 'company-created-at', objectMetadataId: COMPANY_ID, isActive: true },
    {
      id: 'company',
      objectMetadataId: OPPORTUNITY_ID,
      isActive: true,
      relation: {
        type: RelationType.MANY_TO_ONE,
        sourceFieldMetadata: { id: 'company', name: 'company' },
        targetFieldMetadata: { id: 'opportunities', name: 'opportunities' },
        sourceObjectMetadata: {
          id: OPPORTUNITY_ID,
          nameSingular: 'opportunity',
          namePlural: 'opportunities',
        },
        targetObjectMetadata: {
          id: COMPANY_ID,
          nameSingular: 'company',
          namePlural: 'companies',
        },
      },
    },
  ].map((field) => [field.id, field]),
);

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
        objectMetadataId: OPPORTUNITY_ID,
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
        objectMetadataId: OPPORTUNITY_ID,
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
        objectMetadataId: OPPORTUNITY_ID,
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
        objectMetadataId: OPPORTUNITY_ID,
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
