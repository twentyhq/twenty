import { FormFieldInput } from '@/object-record/record-field/ui/components/FormFieldInput';
import { type FieldDefinition } from '@/object-record/record-field/ui/types/FieldDefinition';
import { type FieldMetadata } from '@/object-record/record-field/ui/types/FieldMetadata';
import { isFieldMorphRelationManyToOne } from '@/object-record/record-field/ui/types/guards/isFieldMorphRelationManyToOne';
import { type VariablePickerComponent } from '@/ui/input/types/VariablePickerComponent';
import { WorkflowVariablePicker } from '@/workflow/workflow-variables/components/WorkflowVariablePicker';
import { useGetVariableObjectMetadataId } from '@/workflow/workflow-variables/hooks/useGetVariableObjectMetadataId';
import { isString } from '@sniptt/guards';
import { type JsonValue } from 'type-fest';

type WorkflowRecordFieldInputProps = {
  field: FieldDefinition<FieldMetadata>;
  defaultValue: JsonValue;
  onChange: (value: JsonValue) => void;
  onClear: () => void;
  readonly?: boolean;
  VariablePicker?: VariablePickerComponent;
};

export const WorkflowRecordFieldInput = ({
  field,
  defaultValue,
  onChange,
  onClear,
  readonly,
  VariablePicker = WorkflowVariablePicker,
}: WorkflowRecordFieldInputProps) => {
  const getVariableObjectMetadataId = useGetVariableObjectMetadataId();

  // A variable picked for a morph relation only carries the record id; the
  // object it points to comes from the variable's output schema.
  const handleChange = (value: JsonValue) =>
    onChange(
      isFieldMorphRelationManyToOne(field) && isString(value)
        ? {
            targetObjectMetadataId: getVariableObjectMetadataId(value),
            id: value,
          }
        : value,
    );

  return (
    <FormFieldInput
      field={field}
      defaultValue={defaultValue}
      onChange={handleChange}
      onClear={onClear}
      VariablePicker={VariablePicker}
      readonly={readonly}
    />
  );
};
