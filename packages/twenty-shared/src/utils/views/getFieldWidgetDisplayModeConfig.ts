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

export const getFieldWidgetDefaultDisplayMode = (
  fieldType: FieldMetadataType,
) =>
  FIELD_WIDGET_CONFIG[fieldType]?.defaultDisplayMode ?? FieldDisplayMode.FIELD;

export const getFieldWidgetAvailableDisplayModes = ({
  fieldType,
  relationType,
  isMorphJunction = false,
}: {
  fieldType: FieldMetadataType;
  relationType?: RelationType | null;
  isMorphJunction?: boolean;
}) => {
  const availableDisplayModes = FIELD_WIDGET_CONFIG[fieldType]
    ?.availableDisplayModes ?? [FieldDisplayMode.FIELD];

  if (relationType !== RelationType.ONE_TO_MANY || isMorphJunction) {
    return availableDisplayModes.filter(
      (displayMode) => displayMode !== FieldDisplayMode.TABLE,
    );
  }

  return availableDisplayModes;
};
