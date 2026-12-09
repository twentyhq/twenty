import { getRecordFormAddressFieldDefaultValue } from '@/object-record/record-form/utils/getRecordFormAddressFieldDefaultValue';
import { FieldMetadataType } from '~/generated-metadata/graphql';

const STORED_ADDRESS_DEFAULT_VALUE = {
  addressStreet1: "''",
  addressStreet2: null,
  addressCity: null,
  addressState: null,
  addressPostcode: null,
  addressCountry: null,
  addressLat: null,
  addressLng: null,
};

describe('getRecordFormAddressFieldDefaultValue', () => {
  it('returns an empty address with the unquoted default country', () => {
    expect(
      getRecordFormAddressFieldDefaultValue({
        type: FieldMetadataType.ADDRESS,
        defaultValue: {
          ...STORED_ADDRESS_DEFAULT_VALUE,
          addressCountry: "'Portugal'",
        },
      }),
    ).toEqual({
      addressStreet1: '',
      addressStreet2: '',
      addressCity: '',
      addressState: '',
      addressPostcode: '',
      addressCountry: 'Portugal',
      addressLat: null,
      addressLng: null,
    });
  });

  it.each([null, '', "''"])(
    'returns undefined when the default country is %p',
    (addressCountry) => {
      expect(
        getRecordFormAddressFieldDefaultValue({
          type: FieldMetadataType.ADDRESS,
          defaultValue: { ...STORED_ADDRESS_DEFAULT_VALUE, addressCountry },
        }),
      ).toBeUndefined();
    },
  );

  it('returns undefined when the field has no default value', () => {
    expect(
      getRecordFormAddressFieldDefaultValue({
        type: FieldMetadataType.ADDRESS,
        defaultValue: null,
      }),
    ).toBeUndefined();
  });

  it('returns undefined for non-address fields', () => {
    expect(
      getRecordFormAddressFieldDefaultValue({
        type: FieldMetadataType.TEXT,
        defaultValue: { addressCountry: "'Portugal'" },
      }),
    ).toBeUndefined();
  });
});
