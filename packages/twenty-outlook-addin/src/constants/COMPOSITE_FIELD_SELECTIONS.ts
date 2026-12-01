import { FieldMetadataType } from 'twenty-shared/types';
import { doNotTranslate } from 'twenty-shared/i18n';

export const COMPOSITE_FIELD_SELECTIONS: Partial<
  Record<FieldMetadataType, string>
> = doNotTranslate({
  [FieldMetadataType.FULL_NAME]: '{ firstName lastName }',
  [FieldMetadataType.EMAILS]: '{ primaryEmail additionalEmails }',
  [FieldMetadataType.PHONES]:
    '{ primaryPhoneNumber primaryPhoneCountryCode primaryPhoneCallingCode additionalPhones }',
  [FieldMetadataType.LINKS]: '{ primaryLinkUrl primaryLinkLabel }',
  [FieldMetadataType.CURRENCY]: '{ amountMicros currencyCode }',
  [FieldMetadataType.ADDRESS]:
    '{ addressStreet1 addressStreet2 addressCity addressState addressCountry addressPostcode }',
});
