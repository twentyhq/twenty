import { FieldMetadataType } from 'twenty-shared/types';

import { isFieldDiffValueEmpty } from '@/activities/timeline-activities/utils/isFieldDiffValueEmpty';

describe('isFieldDiffValueEmpty', () => {
  it.each([
    ['a missing text', FieldMetadataType.TEXT, undefined],
    ['an empty text', FieldMetadataType.TEXT, ''],
    ['a cleared select', FieldMetadataType.SELECT, null],
    [
      'a currency without an amount',
      FieldMetadataType.CURRENCY,
      { amountMicros: null, currencyCode: 'USD' },
    ],
    ['a cleared relation', FieldMetadataType.RELATION, { id: null }],
    [
      'a cleared morph relation',
      FieldMetadataType.MORPH_RELATION,
      { id: null },
    ],
  ])('should be true for %s', (_description, type, value) => {
    expect(isFieldDiffValueEmpty({ fieldMetadataItem: { type }, value })).toBe(
      true,
    );
  });

  it.each([
    ['false', FieldMetadataType.BOOLEAN, false],
    ['zero', FieldMetadataType.NUMBER, 0],
    ['a select option', FieldMetadataType.SELECT, 'OPEN'],
    [
      'a zero amount',
      FieldMetadataType.CURRENCY,
      { amountMicros: 0, currencyCode: 'USD' },
    ],
    ['a relation', FieldMetadataType.RELATION, { id: 'record-id' }],
    [
      'phones stored with serialized additional phones',
      FieldMetadataType.PHONES,
      {
        primaryPhoneNumber: '',
        primaryPhoneCountryCode: '',
        additionalPhones:
          '[{"number":"612345678","callingCode":"+33","countryCode":"FR"}]',
      },
    ],
  ])('should be false for %s', (_description, type, value) => {
    expect(isFieldDiffValueEmpty({ fieldMetadataItem: { type }, value })).toBe(
      false,
    );
  });
});
