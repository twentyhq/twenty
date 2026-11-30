import { type ObjectRecordOperation } from '@/object-record/types/ObjectRecordOperation';
import { type ObjectRecordOperationUpdateInput } from '@/object-record/types/ObjectRecordOperationUpdateInput';

const isUpdateInputTouchingFields = ({
  updateInput,
  fieldNames,
}: {
  updateInput: Pick<ObjectRecordOperationUpdateInput, 'updatedFields'>;
  fieldNames: string[];
}) =>
  updateInput.updatedFields.some((updatedField) =>
    Object.keys(updatedField).some((fieldName) =>
      fieldNames.includes(fieldName),
    ),
  );

export const isObjectRecordOperationTouchingFields = ({
  operation,
  fieldNames,
}: {
  operation: ObjectRecordOperation;
  fieldNames: string[];
}) => {
  if (operation.type === 'update-one') {
    return isUpdateInputTouchingFields({
      updateInput: operation.result.updateInput,
      fieldNames,
    });
  }

  if (operation.type === 'update-many') {
    return operation.result.updateInputs.some((updateInput) =>
      isUpdateInputTouchingFields({ updateInput, fieldNames }),
    );
  }

  return true;
};
