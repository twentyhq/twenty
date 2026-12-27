import { findInverseObjectField } from '@/settings/roles/role-permissions/field-permissions/utils/findInverseObjectField';
import { getMockFieldMetadataItemOrThrow } from '~/testing/utils/getMockFieldMetadataItemOrThrow';
import { getMockObjectMetadataItemOrThrow } from '~/testing/utils/getMockObjectMetadataItemOrThrow';

const COMPANY = getMockObjectMetadataItemOrThrow('company');
const PERSON = getMockObjectMetadataItemOrThrow('person');
const PERSON_COMPANY = getMockFieldMetadataItemOrThrow({
  objectMetadataItem: PERSON,
  fieldName: 'company',
});
const COMPANY_PEOPLE = getMockFieldMetadataItemOrThrow({
  objectMetadataItem: COMPANY,
  fieldName: 'people',
});

const METADATA = {
  fieldMetadataItems: [PERSON_COMPANY, COMPANY_PEOPLE],
  objectMetadataItems: [PERSON, COMPANY],
};

describe('findInverseObjectField', () => {
  it('should find the other side of a relation', () => {
    expect(
      findInverseObjectField({
        fieldMetadataItem: PERSON_COMPANY,
        ...METADATA,
      }),
    ).toEqual({
      objectUniversalIdentifier: COMPANY.universalIdentifier,
      fieldUniversalIdentifier: COMPANY_PEOPLE.universalIdentifier,
    });
  });

  it('should find nothing for a field that is not a relation or whose inverse is unknown', () => {
    expect(
      findInverseObjectField({
        fieldMetadataItem: getMockFieldMetadataItemOrThrow({
          objectMetadataItem: COMPANY,
          fieldName: 'name',
        }),
        ...METADATA,
      }),
    ).toBeUndefined();
    expect(
      findInverseObjectField({
        fieldMetadataItem: PERSON_COMPANY,
        ...METADATA,
        fieldMetadataItems: [PERSON_COMPANY],
      }),
    ).toBeUndefined();
  });
});
