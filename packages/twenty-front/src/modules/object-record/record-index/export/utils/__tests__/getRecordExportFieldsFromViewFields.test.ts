import { getRecordExportFieldsFromViewFields } from '@/object-record/record-index/export/utils/getRecordExportFieldsFromViewFields';
import { buildRecordExportColumns } from 'twenty-shared/utils';
import { getMockObjectMetadataItemOrThrow } from '~/testing/utils/getMockObjectMetadataItemOrThrow';
import { getTestEnrichedObjectMetadataItemsMock } from '~/testing/utils/getTestEnrichedObjectMetadataItemsMock';

describe('getRecordExportFieldsFromViewFields', () => {
  const objectMetadataItems = getTestEnrichedObjectMetadataItemsMock();
  const person = getMockObjectMetadataItemOrThrow('person');
  const company = getMockObjectMetadataItemOrThrow('company');
  const city = person.fields.find(({ name }) => name === 'city')!;
  const personCompany = person.fields.find(({ name }) => name === 'company')!;
  const companyName = company.fields.find(({ name }) => name === 'name')!;
  const companyAddress = company.fields.find(({ name }) => name === 'address')!;

  it('names columns as the table does and reads lookups through their relation', () => {
    const columns = buildRecordExportColumns(
      getRecordExportFieldsFromViewFields({
        viewFields: [
          { fieldMetadataId: city.id, label: 'Town' },
          {
            fieldMetadataId: personCompany.id,
            relationTargetFieldMetadataId: companyName.id,
          },
          {
            fieldMetadataId: personCompany.id,
            relationTargetFieldMetadataId: companyAddress.id,
            label: 'HQ',
          },
        ],
        objectMetadataItem: person,
        objectMetadataItems,
      }),
    );

    expect(columns.slice(0, 3)).toEqual([
      expect.objectContaining({ fieldName: 'id' }),
      expect.objectContaining({ fieldName: 'city', label: 'Town' }),
      expect.objectContaining({
        fieldName: 'name',
        label: `${personCompany.label} › ${companyName.label}`,
        relationFieldName: 'company',
      }),
    ]);
    expect(columns.slice(3)).toContainEqual(
      expect.objectContaining({
        fieldName: 'address',
        label: 'HQ / City',
        subFieldName: 'addressCity',
        relationFieldName: 'company',
      }),
    );
  });
});
