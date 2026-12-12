import { FormFieldInput } from '@/object-record/record-field/ui/components/FormFieldInput';
import { type FieldDefinition } from '@/object-record/record-field/ui/types/FieldDefinition';
import { type FieldMetadata } from '@/object-record/record-field/ui/types/FieldMetadata';
import { isFieldRelationJunction } from '@/object-record/record-field/ui/types/guards/isFieldRelationJunction';
import { WorkflowJunctionRelationFieldInput } from '@/workflow/workflow-steps/workflow-actions/components/WorkflowJunctionRelationFieldInput';
import { WorkflowVariablePicker } from '@/workflow/workflow-variables/components/WorkflowVariablePicker';
import { type JsonValue } from 'type-fest';

type WorkflowRecordActionFieldInputProps = {
  field: FieldDefinition<FieldMetadata>;
  defaultValue: JsonValue;
  onChange: (value: JsonValue) => void;
  onClear: () => void;
  readonly?: boolean;
};

export const WorkflowRecordActionFieldInput = ({
  field,
  defaultValue,
  onChange,
  onClear,
  readonly,
}: WorkflowRecordActionFieldInputProps) => {
  if (isFieldRelationJunction(field)) {
    return (
      <WorkflowJunctionRelationFieldInput
        field={field}
        defaultValue={defaultValue}
        onChange={onChange}
        readonly={readonly}
      />
    );
  }

  return (
    <FormFieldInput
      field={field}
      defaultValue={defaultValue}
      onChange={onChange}
      onClear={onClear}
      VariablePicker={WorkflowVariablePicker}
      readonly={readonly}
    />
  );
};
