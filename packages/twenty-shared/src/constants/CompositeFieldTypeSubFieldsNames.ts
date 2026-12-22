import { FieldMetadataType } from '@/types';

export const COMPOSITE_FIELD_TYPE_SUB_FIELDS_NAMES = {
  [FieldMetadataType.CURRENCY]: {
    amountMicros: 'amountMicros',
    currencyCode: 'currencyCode',
  },
  [FieldMetadataType.EMAILS]: {
    primaryEmail: 'primaryEmail',
    additionalEmails: 'additionalEmails',
    categories: 'categories',
  },
  [FieldMetadataType.LINKS]: {
    primaryLinkUrl: 'primaryLinkUrl',
    primaryLinkLabel: 'primaryLinkLabel',
    secondaryLinks: 'secondaryLinks',
  },
  [FieldMetadataType.PHONES]: {
    primaryPhoneCallingCode: 'primaryPhoneCallingCode',
    primaryPhoneCountryCode: 'primaryPhoneCountryCode',
    primaryPhoneNumber: 'primaryPhoneNumber',
    primaryPhoneCategory: 'primaryPhoneCategory',
    additionalPhones: 'additionalPhones',
  },
  [FieldMetadataType.FULL_NAME]: {
    firstName: 'firstName',
    lastName: 'lastName',
  },
  [FieldMetadataType.ADDRESS]: {
    addressStreet1: 'addressStreet1',
    addressStreet2: 'addressStreet2',
    addressCity: 'addressCity',
    addressState: 'addressState',
    addressCountry: 'addressCountry',
    addressPostcode: 'addressPostcode',
    addressLat: 'addressLat',
    addressLng: 'addressLng',
  },
  [FieldMetadataType.ACTOR]: {
    source: 'source',
    name: 'name',
    workspaceMemberId: 'workspaceMemberId',
    context: 'context',
  },
  [FieldMetadataType.RICH_TEXT]: {
    blocknote: 'blocknote',
    markdown: 'markdown',
    tiptap: 'tiptap',
    files: 'files',
  },
  [FieldMetadataType.ICON]: {
    name: 'name',
    color: 'color',
    backgroundColor: 'backgroundColor',
  },
  [FieldMetadataType.AVATAR]: {
    iconName: 'iconName',
    iconColor: 'iconColor',
    emoji: 'emoji',
    backgroundColor: 'backgroundColor',
    files: 'files',
  },
} as const;
