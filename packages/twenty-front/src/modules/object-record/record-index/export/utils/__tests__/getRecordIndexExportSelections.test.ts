import { type ObjectPermissionsByObjectMetadataId } from '@/object-metadata/types/ObjectPermissionsByObjectMetadataId';
import { getDefaultObjectPermissions } from '@/object-metadata/utils/getDefaultObjectPermissions';
import { getRecordIndexExportSelections } from '@/object-record/record-index/export/utils/getRecordIndexExportSelections';
import { AggregateOperations } from '@/object-record/record-table/constants/AggregateOperations';
import { ViewType } from '@/views/types/ViewType';
import { buildRecordExportQuery, isDefined } from 'twenty-shared/utils';
import { getMockObjectMetadataItemOrThrow } from '~/testing/utils/getMockObjectMetadataItemOrThrow';
import { getTestEnrichedObjectMetadataItemsMock } from '~/testing/utils/getTestEnrichedObjectMetadataItemsMock';

describe('getRecordIndexExportSelections', () => {
  const objectMetadataItems = getTestEnrichedObjectMetadataItemsMock();
  const person = getMockObjectMetadataItemOrThrow('person');
  const company = getMockObjectMetadataItemOrThrow('company');
  const findFieldOrThrow = ({
    objectMetadataItem,
    fieldName,
  }: {
    objectMetadataItem: Pick<typeof person, 'fields'>;
    fieldName: string;
  }) => {
    const field = objectMetadataItem.fields.find(
      ({ name }) => name === fieldName,
    );

    if (!isDefined(field)) {
      throw new Error(`Field ${fieldName} not found`);
    }

    return field;
  };
  const city = findFieldOrThrow({
    objectMetadataItem: person,
    fieldName: 'city',
  });
  const jobTitle = findFieldOrThrow({
    objectMetadataItem: person,
    fieldName: 'jobTitle',
  });
  const personCompany = findFieldOrThrow({
    objectMetadataItem: person,
    fieldName: 'company',
  });
  const companyName = findFieldOrThrow({
    objectMetadataItem: company,
    fieldName: 'name',
  });
  const companyEmployees = findFieldOrThrow({
    objectMetadataItem: company,
    fieldName: 'employees',
  });
  const opportunity = getMockObjectMetadataItemOrThrow('opportunity');
  const personOpportunities = findFieldOrThrow({
    objectMetadataItem: person,
    fieldName: 'pointOfContactForOpportunities',
  });
  const opportunityName = findFieldOrThrow({
    objectMetadataItem: opportunity,
    fieldName: 'name',
  });
  const opportunityAmount = findFieldOrThrow({
    objectMetadataItem: opportunity,
    fieldName: 'amount',
  });
  const relationScope = { filters: [], filterGroups: [], sorts: [], limit: 3 };
  const openDealsFilter = { stage: { in: ['NEW'] } };

  const exportQuery = (
    isLookupColumnsEnabled: boolean,
    objectPermissionsByObjectMetadataId: ObjectPermissionsByObjectMetadataId = {},
  ) =>
    buildRecordExportQuery({
      objectNameSingular: 'person',
      objectNamePlural: 'people',
      selections: getRecordIndexExportSelections({
        recordFields: [
          {
            fieldMetadataItemId: personCompany.id,
            isCanonical: false,
            relationTargetFieldMetadataId: companyName.id,
          },
          { fieldMetadataItemId: city.id },
          { fieldMetadataItemId: personCompany.id },
          {
            fieldMetadataItemId: personCompany.id,
            isCanonical: false,
            relationTargetFieldMetadataId: companyEmployees.id,
          },
          {
            fieldMetadataItemId: personCompany.id,
            isCanonical: false,
            relationTargetFieldMetadataId: null,
          },
        ],
        objectMetadataItem: person,
        objectMetadataItems,
        isLookupColumnsEnabled,
        objectPermissionsByObjectMetadataId,
        scopedRelationAliases: [],
      }),
    }).query;

  it('selects own columns, relation ids and lookup fields, leaving out columns it cannot export yet', () => {
    expect(exportQuery(true)).toContain(
      '{ node { id company { name employees } city companyId } }',
    );
  });

  it('leaves out lookup columns of records the user cannot read', () => {
    expect(
      exportQuery(true, {
        [company.id]: {
          ...getDefaultObjectPermissions(),
          canReadAllRecords: false,
        },
      }),
    ).toContain('{ node { id city companyId } }');
  });

  it('exports lookup columns as their plain relation while they are disabled', () => {
    expect(exportQuery(false)).toContain('{ node { id companyId city } }');
  });

  it('selects the aggregate of a summary column and the records of a list column, with their scope as arguments', () => {
    const selections = getRecordIndexExportSelections({
      recordFields: [
        {
          id: 'open-deals-amount',
          fieldMetadataItemId: personOpportunities.id,
          isCanonical: false,
          relationScope,
        },
        {
          id: 'open-deals',
          fieldMetadataItemId: personOpportunities.id,
          isCanonical: false,
          relationScope,
        },
      ],
      objectMetadataItem: person,
      objectMetadataItems,
      isLookupColumnsEnabled: true,
      objectPermissionsByObjectMetadataId: {},
      scopedRelationAliases: [
        {
          recordFieldId: 'open-deals-amount',
          relationWithArguments: {
            relationFieldName: personOpportunities.name,
            filter: openDealsFilter,
            first: 1,
            recordGqlFields: { id: true },
          },
          relationObjectMetadataItem: opportunity,
          summary: {
            aggregateOperation: AggregateOperations.SUM,
            aggregatedFieldMetadataItem: opportunityAmount,
            aggregateGqlFieldName: 'sumAmountAmountMicros',
          },
          isRestricted: false,
          reachedObjectMetadataItemIds: [opportunity.id],
        },
        {
          recordFieldId: 'open-deals',
          relationWithArguments: {
            relationFieldName: personOpportunities.name,
            filter: openDealsFilter,
            first: 3,
            recordGqlFields: { id: true },
          },
          relationObjectMetadataItem: opportunity,
          isRestricted: false,
          reachedObjectMetadataItemIds: [opportunity.id],
        },
      ],
    });

    expect(selections.slice(1)).toEqual([
      {
        fieldName: personOpportunities.name,
        responseKey: expect.stringMatching(/^pointOfContactForOpportunities_/),
        arguments: {
          relationObjectNameSingular: 'opportunity',
          filter: openDealsFilter,
          first: 1,
        },
        selections: [{ fieldName: 'sumAmountAmountMicros', selections: [] }],
      },
      {
        fieldName: personOpportunities.name,
        responseKey: expect.stringMatching(/^pointOfContactForOpportunities_/),
        arguments: {
          relationObjectNameSingular: 'opportunity',
          filter: openDealsFilter,
          first: 3,
        },
        selections: [
          {
            fieldName: 'edges',
            selections: [
              {
                fieldName: 'node',
                selections: [
                  { fieldName: opportunityName.name, selections: [] },
                ],
              },
            ],
          },
        ],
      },
    ]);
  });

  it('leaves out restricted scoped columns', () => {
    expect(
      getRecordIndexExportSelections({
        recordFields: [
          {
            id: 'restricted',
            fieldMetadataItemId: personOpportunities.id,
            isCanonical: false,
            relationScope,
          },
        ],
        objectMetadataItem: person,
        objectMetadataItems,
        isLookupColumnsEnabled: true,
        objectPermissionsByObjectMetadataId: {},
        scopedRelationAliases: [
          {
            recordFieldId: 'restricted',
            relationWithArguments: {
              relationFieldName: personOpportunities.name,
              recordGqlFields: { id: true },
            },
            relationObjectMetadataItem: opportunity,
            isRestricted: true,
            reachedObjectMetadataItemIds: [opportunity.id],
          },
        ],
      }).map(({ fieldName }) => fieldName),
    ).toEqual(['id']);
  });

  it('exports a scoped column without its scope as the plain relation', () => {
    expect(
      getRecordIndexExportSelections({
        recordFields: [
          {
            id: 'scoped-company',
            fieldMetadataItemId: personCompany.id,
            isCanonical: false,
            relationTargetFieldMetadataId: companyName.id,
            relationScope,
          },
        ],
        objectMetadataItem: person,
        objectMetadataItems,
        isLookupColumnsEnabled: false,
        objectPermissionsByObjectMetadataId: {},
        scopedRelationAliases: [],
      }).map(({ fieldName }) => fieldName),
    ).toEqual(['id', 'companyId']);
  });

  it('adds the group-by field of a board, which the board may hide', () => {
    const exportSelections = (viewType: ViewType) =>
      getRecordIndexExportSelections({
        recordFields: [{ fieldMetadataItemId: city.id }],
        objectMetadataItem: person,
        objectMetadataItems,
        isLookupColumnsEnabled: true,
        objectPermissionsByObjectMetadataId: {},
        scopedRelationAliases: [],
        viewType,
        groupByFieldMetadataItemId: jobTitle.id,
      }).map(({ fieldName }) => fieldName);

    expect(exportSelections(ViewType.KANBAN)).toEqual([
      'id',
      'city',
      'jobTitle',
    ]);
    expect(exportSelections(ViewType.TABLE)).toEqual(['id', 'city']);
  });
});
