import { getSpreadSheetFieldValidationDefinitions } from '@/object-record/spreadsheet-import/utils/getSpreadSheetFieldValidationDefinitions';
import { FieldMetadataType } from '~/generated-metadata/graphql';

const isValidForEveryDefinition = ({
  type,
  subFieldKey,
  value,
}: {
  type: FieldMetadataType;
  subFieldKey: string;
  value: string;
}) =>
  getSpreadSheetFieldValidationDefinitions({
    type,
    fieldName: 'Field',
    subFieldKey,
    categoryValues: ['MOBILE', 'WORK'],
  }).every(
    (definition) => definition.rule !== 'function' || definition.isValid(value),
  );

describe('getSpreadSheetFieldValidationDefinitions', () => {
  it.each([
    ['{"tim@twenty.com": "WORK"}', true],
    ['{"tim@twenty.com": "HOME"}', false],
    ['["WORK"]', false],
    ['not json', false],
  ])('validates email categories %s', (value, expected) => {
    expect(
      isValidForEveryDefinition({
        type: FieldMetadataType.EMAILS,
        subFieldKey: 'categories',
        value,
      }),
    ).toBe(expected);
  });

  it.each([
    [
      '[{"number": "698765432", "callingCode": "+33", "countryCode": "FR", "category": "MOBILE"}]',
      true,
    ],
    [
      '[{"number": "698765432", "callingCode": "+33", "countryCode": "FR"}]',
      true,
    ],
    [
      '[{"number": "698765432", "callingCode": "+33", "countryCode": "FR", "category": "HOME"}]',
      false,
    ],
  ])('validates additional phone categories %s', (value, expected) => {
    expect(
      isValidForEveryDefinition({
        type: FieldMetadataType.PHONES,
        subFieldKey: 'additionalPhones',
        value,
      }),
    ).toBe(expected);
  });
});
