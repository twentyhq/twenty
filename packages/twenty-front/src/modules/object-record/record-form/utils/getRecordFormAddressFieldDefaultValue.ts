import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { type FieldAddressValue } from '@/object-record/record-field/ui/types/FieldMetadata';
import { addressFieldValueSchema } from '@/object-record/record-field/ui/validation-schemas/addressFieldValueSchema';
import { EMPTY_ADDRESS } from '@/object-record/record-form/constants/EmptyAddress';
import { isNonEmptyString } from '@sniptt/guards';
import { FieldMetadataType } from '~/generated-metadata/graphql';
import { stripSimpleQuotesFromString } from '~/utils/string/stripSimpleQuotesFromString';

export const getRecordFormAddressFieldDefaultValue = (
  fieldMetadataItem: Pick<FieldMetadataItem, 'type' | 'defaultValue'>,
): FieldAddressValue | undefined => {
  if (fieldMetadataItem.type !== FieldMetadataType.ADDRESS) {
    return undefined;
  }

  const parsedDefaultValue = addressFieldValueSchema.safeParse(
    fieldMetadataItem.defaultValue,
  );

  if (
    !parsedDefaultValue.success ||
    !isNonEmptyString(parsedDefaultValue.data.addressCountry)
  ) {
    return undefined;
  }

  const addressCountry = stripSimpleQuotesFromString(
    parsedDefaultValue.data.addressCountry,
  );

  return isNonEmptyString(addressCountry)
    ? { ...EMPTY_ADDRESS, addressCountry }
    : undefined;
};
