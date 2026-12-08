import { Select } from '@/ui/input/components/Select';
import { GenericDropdownContentWidth } from '@/ui/layout/dropdown/constants/GenericDropdownContentWidth';
import { useAtomFamilyStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilyStateValue';
import { WorkflowCodeFieldsDynamicEnumOptionsEffect } from '@/workflow/workflow-steps/workflow-actions/code-action/components/WorkflowCodeFieldsDynamicEnumOptionsEffect';
import { workflowCodeFieldsDynamicEnumOptionsFamilyState } from '@/workflow/workflow-steps/workflow-actions/code-action/states/workflowCodeFieldsDynamicEnumOptionsFamilyState';
import { getWorkflowCodeFieldsEnumArraySelectOptions } from '@/workflow/workflow-steps/workflow-actions/code-action/utils/getWorkflowCodeFieldsEnumArraySelectOptions';
import { useLingui } from '@lingui/react/macro';
import { useId } from 'react';

type WorkflowEditTriggerAppEventInputSelectProps = {
  label: string;
  optionsLogicFunctionUniversalIdentifier: string;
  value: string | undefined;
  triggerInput: Record<string, string> | undefined;
  readonly: boolean;
  onChange: (value: string) => void;
};

export const WorkflowEditTriggerAppEventInputSelect = ({
  label,
  optionsLogicFunctionUniversalIdentifier,
  value,
  triggerInput,
  readonly,
  onChange,
}: WorkflowEditTriggerAppEventInputSelectProps) => {
  const { t } = useLingui();
  const instanceId = useId();

  const workflowCodeFieldsDynamicEnumOptions = useAtomFamilyStateValue(
    workflowCodeFieldsDynamicEnumOptionsFamilyState,
    instanceId,
  );

  return (
    <>
      <WorkflowCodeFieldsDynamicEnumOptionsEffect
        instanceId={instanceId}
        optionsLogicFunctionUniversalIdentifier={
          optionsLogicFunctionUniversalIdentifier
        }
        stepInput={triggerInput}
      />
      <Select
        dropdownId={`workflow-edit-trigger-app-event-input-${instanceId}`}
        label={label}
        fullWidth
        disabled={readonly}
        value={value ?? ''}
        options={[
          { label: t`All`, value: '' },
          ...getWorkflowCodeFieldsEnumArraySelectOptions({
            itemsProperty: undefined,
            selectedValues: [value],
            dynamicEnumOptions: workflowCodeFieldsDynamicEnumOptions,
          }),
        ]}
        onChange={onChange}
        dropdownSideOffset={4}
        dropdownWidth={GenericDropdownContentWidth.ExtraLarge}
      />
    </>
  );
};
