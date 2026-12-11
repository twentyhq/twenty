import { type ObjectRecordOperation } from '@/object-record/types/ObjectRecordOperation';

export const isObjectRecordOperationTouchingFields = ({
  operation,
  fieldNames,
}: {
  operation: ObjectRecordOperation;
  fieldNames: readonly string[];
}) => {
  if (operation.type !== 'update-one' && operation.type !== 'update-many') {
    return true;
  }

  const updateInputs =
    operation.type === 'update-one'
      ? [operation.result.updateInput]
      : operation.result.updateInputs;

  return updateInputs.some(({ updatedFields }) =>
    updatedFields.some((updatedField) =>
      Object.keys(updatedField).some((fieldName) =>
        fieldNames.includes(fieldName),
      ),
    ),
  );
};
