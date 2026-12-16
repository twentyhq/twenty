import { omitEmptyCompositeSubFields } from '@/object-record/record-update-multiple/utils/omitEmptyCompositeSubFields';
import { FieldMetadataType } from 'twenty-shared/types';

describe('omitEmptyCompositeSubFields', () => {
  it('should keep only the address parts that were filled in', () => {
    expect(
      omitEmptyCompositeSubFields({
        fieldType: FieldMetadataType.ADDRESS,
        value: {
          addressStreet1: '9 Sample Road',
          addressStreet2: '',
          addressCity: '',
          addressState: '',
          addressPostcode: '',
          addressCountry: '',
          addressLat: null,
          addressLng: null,
        },
      }),
    ).toEqual({ addressStreet1: '9 Sample Road' });
  });

  it('should keep coordinates picked from an address suggestion', () => {
    expect(
      omitEmptyCompositeSubFields({
        fieldType: FieldMetadataType.ADDRESS,
        value: {
          addressStreet1: '9 Sample Road',
          addressCity: 'Springfield',
          addressPostcode: '',
          addressLat: 48.85,
          addressLng: 2.35,
        },
      }),
    ).toEqual({
      addressStreet1: '9 Sample Road',
      addressCity: 'Springfield',
      addressLat: 48.85,
      addressLng: 2.35,
    });
  });

  it('should keep only the name part that was filled in', () => {
    expect(
      omitEmptyCompositeSubFields({
        fieldType: FieldMetadataType.FULL_NAME,
        value: { firstName: 'Ada', lastName: '' },
      }),
    ).toEqual({ firstName: 'Ada' });
  });

  it('should send list-shaped composite fields unchanged', () => {
    const emails = { primaryEmail: 'ada@example.com', additionalEmails: [] };

    expect(
      omitEmptyCompositeSubFields({
        fieldType: FieldMetadataType.EMAILS,
        value: emails,
      }),
    ).toEqual(emails);
  });

  it('should send currency unchanged', () => {
    const currency = { amountMicros: 1000000, currencyCode: '' };

    expect(
      omitEmptyCompositeSubFields({
        fieldType: FieldMetadataType.CURRENCY,
        value: currency,
      }),
    ).toEqual(currency);
  });
});
