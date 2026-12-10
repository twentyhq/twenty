import { useApplicationConnectedAccountSelectOptions } from '@/accounts/hooks/useApplicationConnectedAccountSelectOptions';
import { FormSelectFieldInput } from '@/object-record/record-field/ui/form-types/components/FormSelectFieldInput';
import { type VariablePickerComponent } from '@/ui/input/types/VariablePickerComponent';

type WorkflowEditActionCodeFieldConnectionSelectProps = {
  label: string;
  inputValue: string | undefined;
  applicationId?: string;
  readonly?: boolean;
  onChange: (value: unknown) => void;
  VariablePicker?: VariablePickerComponent;
};

export const WorkflowEditActionCodeFieldConnectionSelect = ({
  label,
  inputValue,
  applicationId,
  readonly,
  onChange,
  VariablePicker,
}: WorkflowEditActionCodeFieldConnectionSelectProps) => {
  const { options, addAccountCallToAction } =
    useApplicationConnectedAccountSelectOptions(applicationId);

  return (
    <FormSelectFieldInput
      label={label}
      defaultValue={inputValue}
      options={options}
      onChange={onChange}
      VariablePicker={VariablePicker}
      readonly={readonly}
      isNullable
      callToActionButton={addAccountCallToAction}
    />
  );
};
