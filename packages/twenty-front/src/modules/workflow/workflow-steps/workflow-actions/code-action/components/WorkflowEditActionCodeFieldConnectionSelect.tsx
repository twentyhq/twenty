import { useApplicationConnectedAccountSelectOptions } from '@/accounts/hooks/useApplicationConnectedAccountSelectOptions';
import { FormSelectFieldInput } from '@/object-record/record-field/ui/form-types/components/FormSelectFieldInput';
import { type VariablePickerComponent } from '@/ui/input/types/VariablePickerComponent';
import { isString } from '@sniptt/guards';

type WorkflowEditActionCodeFieldConnectionSelectProps = {
  label: string;
  inputValue: unknown;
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
      defaultValue={isString(inputValue) ? inputValue : undefined}
      options={options}
      onChange={onChange}
      VariablePicker={VariablePicker}
      readonly={readonly}
      isNullable
      callToActionButton={addAccountCallToAction}
    />
  );
};
