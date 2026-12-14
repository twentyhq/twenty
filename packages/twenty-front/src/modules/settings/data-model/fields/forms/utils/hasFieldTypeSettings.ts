import { SETTINGS_PREVIEWABLE_FIELD_TYPES } from '@/settings/data-model/constants/SettingsPreviewableFieldTypes';
import { canBeUnique } from '@/settings/data-model/fields/forms/utils/canBeUnique';
import { FieldMetadataType } from '~/generated-metadata/graphql';

const FIELD_TYPES_WITH_SETTINGS: FieldMetadataType[] = [
  FieldMetadataType.ADDRESS,
  FieldMetadataType.ARRAY,
  FieldMetadataType.BOOLEAN,
  FieldMetadataType.CURRENCY,
  FieldMetadataType.DATE,
  FieldMetadataType.DATE_TIME,
  FieldMetadataType.EMAILS,
  FieldMetadataType.FILES,
  FieldMetadataType.LINKS,
  FieldMetadataType.MULTI_SELECT,
  FieldMetadataType.NUMBER,
  FieldMetadataType.PHONES,
  FieldMetadataType.SELECT,
  FieldMetadataType.TEXT,
];

export const hasFieldTypeSettings = (fieldType: FieldMetadataType) =>
  SETTINGS_PREVIEWABLE_FIELD_TYPES.includes(fieldType) &&
  (FIELD_TYPES_WITH_SETTINGS.includes(fieldType) ||
    canBeUnique({ type: fieldType }));
