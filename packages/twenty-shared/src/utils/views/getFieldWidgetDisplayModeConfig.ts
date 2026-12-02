import { FieldDisplayMode, FieldMetadataType, RelationType } from '@/types';

type FieldWidgetFieldTypeConfig = {
  availableDisplayModes: FieldDisplayMode[];
  defaultDisplayMode: FieldDisplayMode;
};

const FIELD_WIDGET_CONFIG: Partial<
  Record<FieldMetadataType, FieldWidgetFieldTypeConfig>
> = {
  [FieldMetadataType.TEXT]: {
    availableDisplayModes: [FieldDisplayMode.FIELD, FieldDisplayMode.EDITOR],
    defaultDisplayMode: FieldDisplayMode.FIELD,
  },
  [FieldMetadataType.RELATION]: {
    availableDisplayModes: [
      FieldDisplayMode.FIELD,
      FieldDisplayMode.CARD,
      FieldDisplayMode.TABLE,
    ],
    defaultDisplayMode: FieldDisplayMode.CARD,
  },
  [FieldMetadataType.MORPH_RELATION]: {
    availableDisplayModes: [FieldDisplayMode.FIELD, FieldDisplayMode.CARD],
    defaultDisplayMode: FieldDisplayMode.CARD,
  },
  [FieldMetadataType.FILES]: {
    availableDisplayModes: [FieldDisplayMode.FIELD, FieldDisplayMode.CARD],
    defaultDisplayMode: FieldDisplayMode.FIELD,
  },
  [FieldMetadataType.RICH_TEXT]: {
    availableDisplayModes: [FieldDisplayMode.FIELD, FieldDisplayMode.EDITOR],
    defaultDisplayMode: FieldDisplayMode.EDITOR,
  },
};

const getFieldWidgetConfig = (fieldType: FieldMetadataType) =>
  FIELD_WIDGET_CONFIG[fieldType];

export const getFieldWidgetDefaultDisplayMode = (
  fieldType: FieldMetadataType,
) =>
  getFieldWidgetConfig(fieldType)?.defaultDisplayMode ?? FieldDisplayMode.FIELD;

export const getFieldWidgetAvailableDisplayModes = (
  fieldType: FieldMetadataType,
  relationType?: RelationType | null,
) => {
  const availableDisplayModes = getFieldWidgetConfig(fieldType)
    ?.availableDisplayModes ?? [FieldDisplayMode.FIELD];

  if (relationType !== RelationType.ONE_TO_MANY) {
    return availableDisplayModes.filter(
      (displayMode) => displayMode !== FieldDisplayMode.TABLE,
    );
  }

  return availableDisplayModes;
};

export const isDisplayModeValidForFieldType = (
  fieldType: FieldMetadataType,
  displayMode: FieldDisplayMode,
  relationType?: RelationType | null,
) =>
  getFieldWidgetAvailableDisplayModes(fieldType, relationType).includes(
    displayMode,
  );
