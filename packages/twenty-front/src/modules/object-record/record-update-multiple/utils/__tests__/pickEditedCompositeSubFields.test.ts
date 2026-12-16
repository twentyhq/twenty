import { pickEditedCompositeSubFields } from '@/object-record/record-update-multiple/utils/pickEditedCompositeSubFields';
import { FieldMetadataType } from 'twenty-shared/types';

const BLANK_ADDRESS = {
  addressStreet1: '',
  addressStreet2: '',
  addressCity: '',
  addressState: '',
  addressPostcode: '',
  addressCountry: '',
  addressLat: null,
  addressLng: null,
};

describe('pickEditedCompositeSubFields', () => {
  it('should send the typed address part and reset coordinates', () => {
    expect(
      pickEditedCompositeSubFields({
        fieldType: FieldMetadataType.ADDRESS,
        previousValue: undefined,
        value: { ...BLANK_ADDRESS, addressStreet1: '9 Sample Road' },
      }),
    ).toEqual({
      addressStreet1: '9 Sample Road',
      addressLat: null,
      addressLng: null,
    });
  });

  it('should keep coordinates picked from an address suggestion', () => {
    expect(
      pickEditedCompositeSubFields({
        fieldType: FieldMetadataType.ADDRESS,
        previousValue: undefined,
        value: {
          ...BLANK_ADDRESS,
          addressStreet1: '9 Sample Road',
          addressCity: 'Springfield',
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

  it('should send a part the user emptied so it gets cleared', () => {
    expect(
      pickEditedCompositeSubFields({
        fieldType: FieldMetadataType.ADDRESS,
        previousValue: {
          addressStreet2: 'Suite 4',
          addressLat: null,
          addressLng: null,
        },
        value: BLANK_ADDRESS,
      }),
    ).toEqual({ addressStreet2: '', addressLat: null, addressLng: null });
  });

  it('should keep only the name part that was filled in', () => {
    expect(
      pickEditedCompositeSubFields({
        fieldType: FieldMetadataType.FULL_NAME,
        previousValue: undefined,
        value: { firstName: 'Ada', lastName: '' },
      }),
    ).toEqual({ firstName: 'Ada' });
  });

  it('should return undefined when nothing was edited', () => {
    expect(
      pickEditedCompositeSubFields({
        fieldType: FieldMetadataType.FULL_NAME,
        previousValue: undefined,
        value: { firstName: '', lastName: '' },
      }),
    ).toBeUndefined();
  });

  it('should leave untouched emails alone', () => {
    expect(
      pickEditedCompositeSubFields({
        fieldType: FieldMetadataType.EMAILS,
        previousValue: undefined,
        value: { primaryEmail: 'ada@example.com', additionalEmails: [] },
      }),
    ).toEqual({ primaryEmail: 'ada@example.com' });
  });
});
