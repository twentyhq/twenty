import { FieldMetadataType, RelationType } from '@/types';
import { isPlainObject } from '@/utils/typeguard/isPlainObject';

const INITIAL_VISIBLE_FIELDS_COUNT_IN_WIDGET = 6;

type RecordTableWidgetField = {
  id: string;
  type: FieldMetadataType;
  isActive?: boolean | null;
  isSystem?: boolean | null;
  settings?: unknown;
};

const getFieldRank = (
  field: RecordTableWidgetField,
  labelIdentifierFieldMetadataId: string | null,
) => {
  if (field.id === labelIdentifierFieldMetadataId) {
    return 0;
  }

  if (field.type !== FieldMetadataType.RELATION) {
    return 1;
  }

  const isOneToMany =
    isPlainObject(field.settings) &&
    field.settings.relationType === RelationType.ONE_TO_MANY;

  return isOneToMany ? 3 : 2;
};

export const getDefaultRecordTableWidgetViewFields = ({
  fields,
  labelIdentifierFieldMetadataId,
}: {
  fields: RecordTableWidgetField[];
  labelIdentifierFieldMetadataId: string | null;
}) =>
  fields
    .filter(
      (field) =>
        field.isActive === true &&
        (field.id === labelIdentifierFieldMetadataId ||
          field.isSystem !== true),
    )
    .sort(
      (fieldA, fieldB) =>
        getFieldRank(fieldA, labelIdentifierFieldMetadataId) -
        getFieldRank(fieldB, labelIdentifierFieldMetadataId),
    )
    .map((field, position) => ({
      fieldMetadataId: field.id,
      position,
      isVisible: position < INITIAL_VISIBLE_FIELDS_COUNT_IN_WIDGET,
    }));
