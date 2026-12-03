import { FieldMetadataType, WidgetType } from 'twenty-shared/types';

export const getPageLayoutFilterBindingInvalidReason = ({
  filterPageLayoutId,
  widgetPageLayoutId,
  widgetType,
  widgetObjectMetadataId,
  fieldObjectMetadataId,
  fieldType,
}: {
  filterPageLayoutId: string;
  widgetPageLayoutId: string;
  widgetType: WidgetType;
  widgetObjectMetadataId: string | null;
  fieldObjectMetadataId: string;
  fieldType: FieldMetadataType;
}) => {
  if (filterPageLayoutId !== widgetPageLayoutId) {
    return 'LAYOUT_MISMATCH';
  }

  if (
    widgetType !== WidgetType.GRAPH &&
    widgetType !== WidgetType.RECORD_TABLE
  ) {
    return 'UNSUPPORTED_WIDGET';
  }

  if (widgetObjectMetadataId !== fieldObjectMetadataId) {
    return 'FIELD_OBJECT_MISMATCH';
  }

  if (
    fieldType !== FieldMetadataType.DATE &&
    fieldType !== FieldMetadataType.DATE_TIME
  ) {
    return 'INCOMPATIBLE_FIELD_TYPE';
  }

  return undefined;
};
