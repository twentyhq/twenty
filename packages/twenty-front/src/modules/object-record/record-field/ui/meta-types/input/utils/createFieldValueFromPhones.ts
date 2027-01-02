import {
  type FieldPhonesValue,
  type PhoneRecord,
} from '@/object-record/record-field/ui/types/FieldMetadata';

export const createFieldValueFromPhones = (
  phones: PhoneRecord[],
): FieldPhonesValue => {
  const [primaryPhone, ...additionalPhones] = phones;

  return {
    primaryPhoneNumber: primaryPhone?.number ?? '',
    primaryPhoneCountryCode: primaryPhone?.countryCode ?? '',
    primaryPhoneCallingCode: primaryPhone?.callingCode ?? '',
    primaryPhoneCategory: primaryPhone?.category ?? null,
    additionalPhones,
  };
};
