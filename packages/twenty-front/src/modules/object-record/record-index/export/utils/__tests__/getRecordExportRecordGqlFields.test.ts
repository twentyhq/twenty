import { getRecordExportRecordGqlFields } from '@/object-record/record-index/export/utils/getRecordExportRecordGqlFields';
import { getMockObjectMetadataItemOrThrow } from '~/testing/utils/getMockObjectMetadataItemOrThrow';
import { getTestEnrichedObjectMetadataItemsMock } from '~/testing/utils/getTestEnrichedObjectMetadataItemsMock';

describe('getRecordExportRecordGqlFields', () => {
  const objectMetadataItems = getTestEnrichedObjectMetadataItemsMock();
  const person = getMockObjectMetadataItemOrThrow('person');
  const company = getMockObjectMetadataItemOrThrow('company');
  const city = person.fields.find(({ name }) => name === 'city')!;
  const personCompany = person.fields.find(({ name }) => name === 'company')!;
  const companyAddress = company.fields.find(({ name }) => name === 'address')!;

  it('selects the related record fields that lookup columns read', () => {
    const recordGqlFields = getRecordExportRecordGqlFields({
      viewFields: [
        { fieldMetadataId: city.id },
        {
          fieldMetadataId: personCompany.id,
          relationTargetFieldMetadataId: companyAddress.id,
        },
      ],
      objectMetadataItem: person,
      objectMetadataItems,
    });

    expect(recordGqlFields).toMatchObject({
      id: true,
      city: true,
      companyId: true,
      company: { id: true, address: true },
    });
  });
});
