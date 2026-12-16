import { isUpdateRecordValueEmpty } from '@/object-record/record-update-multiple/utils/isUpdateRecordValueEmpty';
import { FieldMetadataType } from 'twenty-shared/types';
import { isPlainObject } from 'twenty-shared/utils';
import { type JsonObject } from 'type-fest';

// The bulk form starts blank, so a sub-field counts as edited once it holds a value,
// and stays edited if the user empties it again. The server leaves omitted sub-fields alone.
export const pickEditedCompositeSubFields = ({
  fieldType,
  previousValue,
  value,
}: {
  fieldType: FieldMetadataType;
  previousValue: unknown;
  value: JsonObject;
}): JsonObject | undefined => {
  const previouslyEditedSubFieldNames = isPlainObject(previousValue)
    ? Object.keys(previousValue)
    : [];

  const editedSubFields = Object.fromEntries(
    Object.entries(value).filter(
      ([subFieldName, subFieldValue]) =>
        previouslyEditedSubFieldNames.includes(subFieldName) ||
        !isUpdateRecordValueEmpty(subFieldValue),
    ),
  );

  if (Object.keys(editedSubFields).length === 0) {
    return undefined;
  }

  // Coordinates describe the whole address, so stale ones must not survive a text edit.
  if (fieldType === FieldMetadataType.ADDRESS) {
    return {
      ...editedSubFields,
      addressLat: value.addressLat ?? null,
      addressLng: value.addressLng ?? null,
    };
  }

  return editedSubFields;
};
