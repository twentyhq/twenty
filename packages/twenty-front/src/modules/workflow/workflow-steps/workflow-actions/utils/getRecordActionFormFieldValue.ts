import { type FieldDefinition } from '@/object-record/record-field/ui/types/FieldDefinition';
import { type FieldMetadata } from '@/object-record/record-field/ui/types/FieldMetadata';
import { isFieldRelationManyToOne } from '@/object-record/record-field/ui/types/guards/isFieldRelationManyToOne';
import { type RecordActionFieldValues } from '@/workflow/workflow-steps/workflow-actions/utils/buildUpdatedRecordActionFormData';
import { isString } from '@sniptt/guards';
import { isPlainObject } from 'twenty-shared/utils';
import { type JsonValue } from 'type-fest';

export const getRecordActionFormFieldValue = ({
  formData,
  fieldDefinition,
}: {
  formData: RecordActionFieldValues;
  fieldDefinition: FieldDefinition<FieldMetadata>;
}): JsonValue => {
  const fieldValue = formData[fieldDefinition.metadata.fieldName];

  if (
    !isFieldRelationManyToOne(fieldDefinition) ||
    !isPlainObject(fieldValue)
  ) {
    return fieldValue;
  }

  return isString(fieldValue.id) ? fieldValue.id : fieldValue;
};
