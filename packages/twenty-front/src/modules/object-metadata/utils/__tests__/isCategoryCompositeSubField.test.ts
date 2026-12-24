import { isCategoryCompositeSubField } from '@/object-metadata/utils/isCategoryCompositeSubField';
import { FieldMetadataType } from 'twenty-shared/types';

describe('isCategoryCompositeSubField', () => {
  it.each([
    [FieldMetadataType.PHONES, 'primaryPhoneCategory', true],
    [FieldMetadataType.EMAILS, 'categories', true],
    [FieldMetadataType.PHONES, 'primaryPhoneNumber', false],
    [FieldMetadataType.EMAILS, 'primaryEmail', false],
    [FieldMetadataType.ADDRESS, 'addressCountry', false],
    [FieldMetadataType.TEXT, 'categories', false],
    [FieldMetadataType.PHONES, null, false],
  ])(
    'should tell whether %s.%s is a category sub-field',
    (fieldType, subFieldName, expected) => {
      expect(isCategoryCompositeSubField({ fieldType, subFieldName })).toBe(
        expected,
      );
    },
  );
});
