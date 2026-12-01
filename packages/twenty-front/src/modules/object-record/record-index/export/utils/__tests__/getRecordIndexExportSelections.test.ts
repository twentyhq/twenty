import { getRecordIndexExportSelections } from '@/object-record/record-index/export/utils/getRecordIndexExportSelections';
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

  const exportQuery = (isLookupColumnsEnabled: boolean) =>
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
      }),
    });

  it('selects own columns, relation ids and lookup fields, leaving out columns it cannot export yet', () => {
    expect(exportQuery(true)).toContain(
      '{ node { id company { name employees } city companyId } }',
    );
  });

  it('exports lookup columns as their plain relation while they are disabled', () => {
    expect(exportQuery(false)).toContain('{ node { id companyId city } }');
  });

  it('leaves out scoped columns, which render as the plain relation while lookups are disabled', () => {
    const exportSelections = (isLookupColumnsEnabled: boolean) =>
      getRecordIndexExportSelections({
        recordFields: [
          {
            fieldMetadataItemId: personCompany.id,
            isCanonical: false,
            relationTargetFieldMetadataId: companyName.id,
            relationScope: {
              filters: [],
              filterGroups: [],
              sorts: [],
              limit: 3,
            },
          },
        ],
        objectMetadataItem: person,
        objectMetadataItems,
        isLookupColumnsEnabled,
      }).map(({ fieldName }) => fieldName);

    expect(exportSelections(true)).toEqual(['id']);
    expect(exportSelections(false)).toEqual(['id', 'companyId']);
  });

  it('adds the group-by field of a board, which the board may hide', () => {
    const exportSelections = (viewType: ViewType) =>
      getRecordIndexExportSelections({
        recordFields: [{ fieldMetadataItemId: city.id }],
        objectMetadataItem: person,
        objectMetadataItems,
        isLookupColumnsEnabled: true,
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
