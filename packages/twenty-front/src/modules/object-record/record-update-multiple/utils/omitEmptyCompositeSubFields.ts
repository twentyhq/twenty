import { FIELD_TYPES_WITH_INDEPENDENT_SUB_FIELDS } from '@/object-record/record-update-multiple/constants/FieldTypesWithIndependentSubFields';
import { isUpdateRecordValueEmpty } from '@/object-record/record-update-multiple/utils/isUpdateRecordValueEmpty';
import { type FieldMetadataType } from 'twenty-shared/types';
import { isPlainObject } from 'twenty-shared/utils';
import { type JsonValue } from 'type-fest';

// Parts left blank in a bulk edit must keep each record's value; the server skips omitted sub-fields.
export const omitEmptyCompositeSubFields = ({
  fieldType,
  value,
}: {
  fieldType: FieldMetadataType;
  value: JsonValue;
}): JsonValue => {
  if (
    !FIELD_TYPES_WITH_INDEPENDENT_SUB_FIELDS.includes(fieldType) ||
    !isPlainObject(value)
  ) {
    return value;
  }

  return Object.fromEntries(
    Object.entries(value).filter(
      ([, subFieldValue]) => !isUpdateRecordValueEmpty(subFieldValue),
    ),
  );
};
