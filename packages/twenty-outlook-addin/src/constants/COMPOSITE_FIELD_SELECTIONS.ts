import { FieldMetadataType } from 'twenty-shared/types';
import { doNotTranslate } from '../shared/utils/doNotTranslate';

export const COMPOSITE_FIELD_SELECTIONS: Partial<
  Record<FieldMetadataType, string>
> = doNotTranslate({
  [FieldMetadataType.FULL_NAME]: '{ firstName lastName }',
  [FieldMetadataType.EMAILS]: '{ primaryEmail additionalEmails }',
  [FieldMetadataType.PHONES]:
    '{ primaryPhoneNumber primaryPhoneCountryCode primaryPhoneCallingCode }',
  [FieldMetadataType.LINKS]: '{ primaryLinkUrl primaryLinkLabel }',
  [FieldMetadataType.CURRENCY]: '{ amountMicros currencyCode }',
  [FieldMetadataType.ADDRESS]:
    '{ addressStreet1 addressStreet2 addressCity addressState addressCountry addressPostcode }',
});
