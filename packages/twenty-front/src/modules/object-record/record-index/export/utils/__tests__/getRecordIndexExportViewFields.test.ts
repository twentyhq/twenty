import { getRecordIndexExportViewFields } from '@/object-record/record-index/export/utils/getRecordIndexExportViewFields';
import { getMockObjectMetadataItemOrThrow } from '~/testing/utils/getMockObjectMetadataItemOrThrow';
import { getTestEnrichedObjectMetadataItemsMock } from '~/testing/utils/getTestEnrichedObjectMetadataItemsMock';

describe('getRecordIndexExportViewFields', () => {
  const objectMetadataItems = getTestEnrichedObjectMetadataItemsMock();
  const person = getMockObjectMetadataItemOrThrow('person');
  const company = getMockObjectMetadataItemOrThrow('company');
  const city = person.fields.find(({ name }) => name === 'city')!;
  const personCompany = person.fields.find(({ name }) => name === 'company')!;
  const companyName = company.fields.find(({ name }) => name === 'name')!;
  const recordFields = [
    { fieldMetadataItemId: city.id, label: 'Town' },
    {
      fieldMetadataItemId: personCompany.id,
      isCanonical: false,
      relationTargetFieldMetadataId: companyName.id,
    },
    {
      fieldMetadataItemId: personCompany.id,
      isCanonical: false,
      relationTargetFieldMetadataId: null,
    },
  ];

  it('keeps own columns and lookup columns, and leaves out columns it cannot export yet', () => {
    expect(
      getRecordIndexExportViewFields({
        recordFields,
        objectMetadataItem: person,
        objectMetadataItems,
        isLookupColumnsEnabled: true,
      }),
    ).toEqual([
      { fieldMetadataId: city.id, label: 'Town' },
      {
        fieldMetadataId: personCompany.id,
        relationTargetFieldMetadataId: companyName.id,
        label: undefined,
      },
    ]);
  });

  it('leaves out lookup columns while they are disabled', () => {
    expect(
      getRecordIndexExportViewFields({
        recordFields,
        objectMetadataItem: person,
        objectMetadataItems,
        isLookupColumnsEnabled: false,
      }),
    ).toEqual([{ fieldMetadataId: city.id, label: 'Town' }]);
  });
});
