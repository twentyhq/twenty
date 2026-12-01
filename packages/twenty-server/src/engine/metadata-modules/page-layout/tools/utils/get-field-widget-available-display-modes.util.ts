import { type FieldMetadataType, RelationType } from 'twenty-shared/types';

import { FIELD_WIDGET_DISPLAY_MODES_BY_FIELD_TYPE } from 'src/engine/metadata-modules/page-layout/tools/constants/field-widget-display-modes-by-field-type.constant';
import { FieldDisplayMode } from 'src/engine/metadata-modules/page-layout-widget/enums/field-display-mode.enum';

export const getFieldWidgetAvailableDisplayModes = ({
  fieldType,
  relationType,
}: {
  fieldType: FieldMetadataType;
  relationType: RelationType | undefined;
}): FieldDisplayMode[] => {
  const availableDisplayModes = FIELD_WIDGET_DISPLAY_MODES_BY_FIELD_TYPE[
    fieldType
  ] ?? [FieldDisplayMode.FIELD];

  return relationType === RelationType.ONE_TO_MANY
    ? availableDisplayModes
    : availableDisplayModes.filter(
        (displayMode) => displayMode !== FieldDisplayMode.TABLE,
      );
};
