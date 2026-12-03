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

export const getFieldWidgetDisplayModeConfig = ({
  fieldType,
  relationType,
}: {
  fieldType: FieldMetadataType;
  relationType?: RelationType | null;
}): FieldWidgetFieldTypeConfig => {
  const config = FIELD_WIDGET_CONFIG[fieldType] ?? {
    defaultDisplayMode: FieldDisplayMode.FIELD,
    availableDisplayModes: [FieldDisplayMode.FIELD],
  };

  if (
    relationType === RelationType.ONE_TO_MANY ||
    !config.availableDisplayModes.includes(FieldDisplayMode.TABLE)
  ) {
    return config;
  }
  return {
    ...config,
    availableDisplayModes: config.availableDisplayModes.filter(
      (mode) => mode !== FieldDisplayMode.TABLE,
    ),
  };
};
