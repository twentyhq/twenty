import { getRecordIndexExportSelections } from '@/object-record/record-index/export/utils/getRecordIndexExportSelections';
import { buildRecordExportQuery } from 'twenty-shared/utils';
import { getMockObjectMetadataItemOrThrow } from '~/testing/utils/getMockObjectMetadataItemOrThrow';
import { getTestEnrichedObjectMetadataItemsMock } from '~/testing/utils/getTestEnrichedObjectMetadataItemsMock';

describe('getRecordIndexExportSelections', () => {
  const objectMetadataItems = getTestEnrichedObjectMetadataItemsMock();
  const person = getMockObjectMetadataItemOrThrow('person');
  const company = getMockObjectMetadataItemOrThrow('company');
  const findField = (
    objectMetadataItem: Pick<typeof person, 'fields'>,
    fieldName: string,
  ) => {
    const field = objectMetadataItem.fields.find(
      ({ name }) => name === fieldName,
    );

    if (field === undefined) {
      throw new Error(`Field ${fieldName} not found`);
    }

    return field;
  };
  const city = findField(person, 'city');
  const personCompany = findField(person, 'company');
  const companyName = findField(company, 'name');
  const companyEmployees = findField(company, 'employees');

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

  it('leaves out lookup columns while they are disabled', () => {
    expect(exportQuery(false)).toContain('{ node { id city companyId } }');
  });
});
