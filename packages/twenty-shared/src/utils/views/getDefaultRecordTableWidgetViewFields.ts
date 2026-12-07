import { filterFieldsForRecordTableViewCreation } from '@/utils/views/filterFieldsForRecordTableViewCreation';
import { sortFieldsByRelevanceForRecordTableWidget } from '@/utils/views/sortFieldsByRelevanceForRecordTableWidget';
import { type FieldMetadataType } from '@/types';

const DEFAULT_VIEW_FIELD_SIZE = 180;
const INITIAL_VISIBLE_FIELDS_COUNT_IN_WIDGET = 6;

export const getDefaultRecordTableWidgetViewFields = (
  fields: {
    id: string;
    type: FieldMetadataType;
    isActive?: boolean | null;
    isSystem?: boolean | null;
    settings?: object | null;
  }[],
  labelIdentifierFieldMetadataId: string | null,
) =>
  fields
    .filter((field) =>
      filterFieldsForRecordTableViewCreation(
        field,
        labelIdentifierFieldMetadataId,
      ),
    )
    .sort(
      sortFieldsByRelevanceForRecordTableWidget(labelIdentifierFieldMetadataId),
    )
    .map((field, position) => ({
      fieldMetadataId: field.id,
      position,
      size: DEFAULT_VIEW_FIELD_SIZE,
      isVisible: position < INITIAL_VISIBLE_FIELDS_COUNT_IN_WIDGET,
    }));
