import { doNotTranslate } from '../shared/utils/doNotTranslate';

export const COMPOSITE_FIELD_SELECTIONS: Record<string, string> =
  doNotTranslate({
    FULL_NAME: '{ firstName lastName }',
    EMAILS: '{ primaryEmail additionalEmails }',
    PHONES:
      '{ primaryPhoneNumber primaryPhoneCountryCode primaryPhoneCallingCode }',
    LINKS: '{ primaryLinkUrl primaryLinkLabel }',
    CURRENCY: '{ amountMicros currencyCode }',
    ADDRESS:
      '{ addressStreet1 addressStreet2 addressCity addressState addressCountry addressPostcode }',
  });
