import { FieldMetadataType } from 'twenty-shared/types';

import { isCompositeFieldMetadataType } from 'src/engine/metadata-modules/field-metadata/utils/is-composite-field-metadata-type.util';

export const getSubfieldsForAggregateOperation = (
  fieldType: FieldMetadataType,
): string[] | undefined => {
  if (!isCompositeFieldMetadataType(fieldType)) {
    return undefined;
  }
  switch (fieldType) {
    case FieldMetadataType.CURRENCY:
      return ['amountMicros', 'currencyCode'];
    case FieldMetadataType.FULL_NAME:
      return ['firstName', 'lastName'];
    case FieldMetadataType.ADDRESS:
      return [
        'addressStreet1',
        'addressStreet2',
        'addressCity',
        'addressPostcode',
        'addressState',
        'addressCountry',
        'addressLat',
        'addressLng',
      ];
    case FieldMetadataType.LINKS:
      return ['primaryLinkUrl'];
    case FieldMetadataType.ACTOR:
      return ['workspaceMemberId', 'source'];
    case FieldMetadataType.EMAILS:
      return ['primaryEmail'];
    case FieldMetadataType.PHONES:
      return [
        'primaryPhoneNumber',
        'primaryPhoneCountryCode',
        'primaryPhoneCallingCode',
      ];
    case FieldMetadataType.RICH_TEXT:
      return ['blocknote', 'markdown', 'tiptap'];
    case FieldMetadataType.ICON:
      return ['name'];
    case FieldMetadataType.AVATAR:
      return ['iconName', 'emoji', 'files'];
    default:
      throw new Error(`Unsupported composite field type: ${fieldType}`);
  }
};
