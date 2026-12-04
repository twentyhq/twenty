import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { type FieldAddressValue } from '@/object-record/record-field/ui/types/FieldMetadata';
import { isNonEmptyString } from '@sniptt/guards';
import { FieldMetadataType } from '~/generated-metadata/graphql';
import { stripSimpleQuotesFromString } from '~/utils/string/stripSimpleQuotesFromString';

export const getRecordFormAddressFieldDefaultValue = (
  fieldMetadataItem: Pick<FieldMetadataItem, 'type' | 'defaultValue'>,
): FieldAddressValue | undefined => {
  if (fieldMetadataItem.type !== FieldMetadataType.ADDRESS) {
    return undefined;
  }

  const addressCountry = fieldMetadataItem.defaultValue?.addressCountry;

  if (!isNonEmptyString(addressCountry)) {
    return undefined;
  }

  const strippedAddressCountry = stripSimpleQuotesFromString(addressCountry);

  if (!isNonEmptyString(strippedAddressCountry)) {
    return undefined;
  }

  return {
    addressStreet1: '',
    addressStreet2: '',
    addressCity: '',
    addressState: '',
    addressPostcode: '',
    addressCountry: strippedAddressCountry,
    addressLat: null,
    addressLng: null,
  };
};
