import { FormSelectFieldInput } from '@/object-record/record-field/ui/form-types/components/FormSelectFieldInput';
import { useSidePanelMenu } from '@/side-panel/hooks/useSidePanelMenu';
import { type VariablePickerComponent } from '@/ui/input/types/VariablePickerComponent';
import { WorkflowCodeFieldsDynamicEnumDefaultValueEffect } from '@/workflow/workflow-steps/workflow-actions/code-action/components/WorkflowCodeFieldsDynamicEnumDefaultValueEffect';
import { type WorkflowCodeFieldsDynamicEnumOptions } from '@/workflow/workflow-steps/workflow-actions/code-action/types/WorkflowCodeFieldsDynamicEnumOptions';
import { getWorkflowCodeFieldsEnumArraySelectOptions } from '@/workflow/workflow-steps/workflow-actions/code-action/utils/getWorkflowCodeFieldsEnumArraySelectOptions';
import { isNonEmptyString } from '@sniptt/guards';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { isDefined } from 'twenty-shared/utils';
import { type InputSchemaProperty } from 'twenty-shared/workflow';
import { useIcons } from 'twenty-ui/icon/provider';

type WorkflowEditActionCodeFieldEnumSelectProps = {
  label: string;
  inputValue: unknown;
  schemaProperty?: InputSchemaProperty;
  readonly?: boolean;
  onChange: (value: unknown) => void;
  VariablePicker?: VariablePickerComponent;
  dynamicEnumOptions: WorkflowCodeFieldsDynamicEnumOptions;
};

export const WorkflowEditActionCodeFieldEnumSelect = ({
  label,
  inputValue,
  schemaProperty,
  readonly,
  onChange,
  VariablePicker,
  dynamicEnumOptions,
}: WorkflowEditActionCodeFieldEnumSelectProps) => {
  const { getIcon } = useIcons();
  const navigate = useNavigate();
  const { closeSidePanelMenu } = useSidePanelMenu();

  const { callToAction } = dynamicEnumOptions;

  const isInputValueEmpty = !isDefined(inputValue) || inputValue === '';

  // A value emptied by hand stays empty, so only a field that opens empty gets the default, once
  const [canApplyDefaultValue] = useState(isInputValueEmpty);
  const [appliedDefaultValue, setAppliedDefaultValue] = useState<string>();

  const shouldApplyDefaultValue =
    canApplyDefaultValue &&
    !isDefined(appliedDefaultValue) &&
    isInputValueEmpty &&
    !readonly;

  const handleDefaultValueApply = (defaultValue: string) => {
    setAppliedDefaultValue(defaultValue);
    onChange(defaultValue);
  };

  const storedValue = isDefined(inputValue) ? String(inputValue) : undefined;

  return (
    <>
      {shouldApplyDefaultValue &&
        isDefined(dynamicEnumOptions.defaultValue) && (
          <WorkflowCodeFieldsDynamicEnumDefaultValueEffect
            defaultValue={dynamicEnumOptions.defaultValue}
            onApply={handleDefaultValueApply}
          />
        )}
      <FormSelectFieldInput
        // The select keeps its own value, so it remounts to show the applied default
        key={appliedDefaultValue}
        label={label}
        defaultValue={appliedDefaultValue ?? storedValue}
        readonly={readonly}
        onChange={onChange}
        VariablePicker={VariablePicker}
        callToActionButton={
          isDefined(callToAction)
            ? {
                text: callToAction.label,
                Icon: getIcon(callToAction.icon, 'IconPlus'),
                onClick: () => {
                  closeSidePanelMenu();
                  navigate(callToAction.target);
                },
              }
            : undefined
        }
        // Without an empty option the select would display the first loaded option while nothing is stored
        isNullable={isNonEmptyString(
          schemaProperty?.optionsLogicFunctionUniversalIdentifier,
        )}
        options={getWorkflowCodeFieldsEnumArraySelectOptions({
          itemsProperty: schemaProperty,
          selectedValues: [inputValue],
          dynamicEnumOptions: dynamicEnumOptions.options,
        })}
      />
    </>
  );
};
