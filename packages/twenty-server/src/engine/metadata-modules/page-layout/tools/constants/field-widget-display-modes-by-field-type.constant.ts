import { FieldMetadataType } from 'twenty-shared/types';

import { FieldDisplayMode } from 'src/engine/metadata-modules/page-layout-widget/enums/field-display-mode.enum';

export const FIELD_WIDGET_DISPLAY_MODES_BY_FIELD_TYPE: Partial<
  Record<FieldMetadataType, FieldDisplayMode[]>
> = {
  [FieldMetadataType.TEXT]: [FieldDisplayMode.FIELD, FieldDisplayMode.EDITOR],
  [FieldMetadataType.RELATION]: [
    FieldDisplayMode.FIELD,
    FieldDisplayMode.CARD,
    FieldDisplayMode.TABLE,
  ],
  [FieldMetadataType.MORPH_RELATION]: [
    FieldDisplayMode.FIELD,
    FieldDisplayMode.CARD,
  ],
  [FieldMetadataType.FILES]: [FieldDisplayMode.FIELD, FieldDisplayMode.CARD],
  [FieldMetadataType.RICH_TEXT]: [
    FieldDisplayMode.FIELD,
    FieldDisplayMode.EDITOR,
  ],
};
