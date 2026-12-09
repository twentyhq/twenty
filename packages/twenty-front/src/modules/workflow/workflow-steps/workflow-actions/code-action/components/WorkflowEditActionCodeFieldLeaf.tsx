import { useObjectMetadataItems } from '@/object-metadata/hooks/useObjectMetadataItems';
import { FormArrayFieldInput } from '@/object-record/record-field/ui/form-types/components/FormArrayFieldInput';
import { FormBooleanFieldInput } from '@/object-record/record-field/ui/form-types/components/FormBooleanFieldInput';
import { FormMultiRecordPicker } from '@/object-record/record-field/ui/form-types/components/FormMultiRecordPicker';
import { FormMultiSelectFieldInput } from '@/object-record/record-field/ui/form-types/components/FormMultiSelectFieldInput';
import { FormNumberFieldInput } from '@/object-record/record-field/ui/form-types/components/FormNumberFieldInput';
import { FormSelectFieldInput } from '@/object-record/record-field/ui/form-types/components/FormSelectFieldInput';
import { FormSingleRecordPicker } from '@/object-record/record-field/ui/form-types/components/FormSingleRecordPicker';
import { FormTextFieldInput } from '@/object-record/record-field/ui/form-types/components/FormTextFieldInput';
import { WorkflowEditActionAccountSelectFieldInput } from '@/workflow/workflow-steps/workflow-actions/code-action/components/WorkflowEditActionAccountSelectFieldInput';
import { type VariablePickerComponent } from '@/ui/input/types/VariablePickerComponent';
import { type FieldArrayValue } from '@/object-record/record-field/ui/types/FieldMetadata';
import { useAtomFamilyStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilyStateValue';
import { WorkflowCodeFieldsDynamicEnumOptionsEffect } from '@/workflow/workflow-steps/workflow-actions/code-action/components/WorkflowCodeFieldsDynamicEnumOptionsEffect';
import { workflowCodeFieldsDynamicEnumOptionsFamilyState } from '@/workflow/workflow-steps/workflow-actions/code-action/states/workflowCodeFieldsDynamicEnumOptionsFamilyState';
import { getWorkflowCodeFieldsEnumArraySelectOptions } from '@/workflow/workflow-steps/workflow-actions/code-action/utils/getWorkflowCodeFieldsEnumArraySelectOptions';
import { getWorkflowCodeFieldsLeafKind } from '@/workflow/workflow-steps/workflow-actions/code-action/utils/getWorkflowCodeFieldsLeafKind';
import {
  isBoolean,
  isNonEmptyString,
  isNull,
  isNumber,
  isString,
} from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';
import {
  type FunctionInput,
  type InputSchemaProperty,
  isStandaloneVariableString,
} from 'twenty-shared/workflow';
import { useLingui } from '@lingui/react/macro';
import { useId } from 'react';

type WorkflowEditActionCodeFieldLeafProps = {
  label: string;
  inputValue: unknown;
  schemaProperty?: InputSchemaProperty;
  readonly?: boolean;
  onChange: (value: unknown) => void;
  VariablePicker?: VariablePickerComponent;
  applicationId?: string;
  stepInput?: FunctionInput;
};

export const WorkflowEditActionCodeFieldLeaf = ({
  label,
  inputValue,
  schemaProperty,
  readonly,
  onChange,
  VariablePicker,
  applicationId,
  stepInput,
}: WorkflowEditActionCodeFieldLeafProps) => {
  const { t } = useLingui();
  const { objectMetadataItems } = useObjectMetadataItems();

  const leafKind = getWorkflowCodeFieldsLeafKind(schemaProperty);

  const optionsLogicFunctionUniversalIdentifier = (
    leafKind === 'enum-array' ? schemaProperty?.items : schemaProperty
  )?.optionsLogicFunctionUniversalIdentifier;

  const instanceId = useId();

  const workflowCodeFieldsDynamicEnumOptions = useAtomFamilyStateValue(
    workflowCodeFieldsDynamicEnumOptionsFamilyState,
    instanceId,
  );

  const dynamicEnumOptionsEffect = isNonEmptyString(
    optionsLogicFunctionUniversalIdentifier,
  ) ? (
    <WorkflowCodeFieldsDynamicEnumOptionsEffect
      instanceId={instanceId}
      optionsLogicFunctionUniversalIdentifier={
        optionsLogicFunctionUniversalIdentifier
      }
      stepInput={stepInput}
    />
  ) : null;

  if (leafKind === 'dynamic-select') {
    return (
      <WorkflowEditActionAccountSelectFieldInput
        label={label}
        value={isNonEmptyString(inputValue) ? inputValue : undefined}
        applicationId={applicationId}
        connectionProviderName={
          schemaProperty?.optionsSource?.connectionProviderName
        }
        readonly={readonly}
        onChange={onChange}
      />
    );
  }

  if (leafKind === 'record' || leafKind === 'record-array') {
    const objectUniversalIdentifier =
      schemaProperty?.objectUniversalIdentifier ??
      schemaProperty?.items?.objectUniversalIdentifier;

    const recordObjectMetadataItem = isNonEmptyString(objectUniversalIdentifier)
      ? objectMetadataItems.find(
          (objectMetadataItem) =>
            objectMetadataItem.universalIdentifier ===
            objectUniversalIdentifier,
        )
      : undefined;

    if (isDefined(recordObjectMetadataItem)) {
      if (leafKind === 'record') {
        return (
          <FormSingleRecordPicker
            label={label}
            defaultValue={isNonEmptyString(inputValue) ? inputValue : undefined}
            onChange={onChange}
            objectNameSingulars={[recordObjectMetadataItem.nameSingular]}
            disabled={readonly}
            VariablePicker={VariablePicker}
            shouldDisplayRecordFieldsInVariablePicker={true}
          />
        );
      }

      return (
        <FormMultiRecordPicker
          label={label}
          defaultValue={
            Array.isArray(inputValue) ||
            isString(inputValue) ||
            isNull(inputValue)
              ? inputValue
              : undefined
          }
          onChange={onChange}
          objectNameSingular={recordObjectMetadataItem.nameSingular}
          readonly={readonly}
          VariablePicker={VariablePicker}
        />
      );
    }
  }

  if (leafKind === 'enum-array') {
    return (
      <>
        {dynamicEnumOptionsEffect}
        <FormMultiSelectFieldInput
          label={label}
          defaultValue={
            Array.isArray(inputValue) || isStandaloneVariableString(inputValue)
              ? inputValue
              : undefined
          }
          options={getWorkflowCodeFieldsEnumArraySelectOptions({
            itemsProperty: schemaProperty?.items,
            selectedValues: inputValue,
            dynamicEnumOptions: workflowCodeFieldsDynamicEnumOptions,
          })}
          onChange={onChange}
          readonly={readonly}
          VariablePicker={VariablePicker}
        />
      </>
    );
  }

  if (leafKind === 'array') {
    return (
      <FormArrayFieldInput
        label={label}
        defaultValue={
          Array.isArray(inputValue) || isStandaloneVariableString(inputValue)
            ? (inputValue as FieldArrayValue | string)
            : undefined
        }
        onChange={onChange}
        readonly={readonly}
        VariablePicker={VariablePicker}
      />
    );
  }

  if (leafKind === 'boolean') {
    return (
      <FormBooleanFieldInput
        label={label}
        defaultValue={
          isBoolean(inputValue) || isStandaloneVariableString(inputValue)
            ? inputValue
            : undefined
        }
        readonly={readonly}
        onChange={onChange}
        VariablePicker={VariablePicker}
      />
    );
  }

  if (leafKind === 'number') {
    return (
      <FormNumberFieldInput
        label={label}
        defaultValue={
          isNumber(inputValue) || isString(inputValue) ? inputValue : undefined
        }
        readonly={readonly}
        onChange={onChange}
        VariablePicker={VariablePicker}
      />
    );
  }

  if (leafKind === 'enum') {
    return (
      <>
        {dynamicEnumOptionsEffect}
        <FormSelectFieldInput
          label={label}
          defaultValue={
            !isDefined(inputValue)
              ? undefined
              : isString(inputValue)
                ? inputValue
                : String(inputValue)
          }
          readonly={readonly}
          onChange={onChange}
          VariablePicker={VariablePicker}
          // Without an empty option the select would display the first loaded option while nothing is stored
          isNullable={isNonEmptyString(optionsLogicFunctionUniversalIdentifier)}
          options={getWorkflowCodeFieldsEnumArraySelectOptions({
            itemsProperty: schemaProperty,
            selectedValues: [inputValue],
            dynamicEnumOptions: workflowCodeFieldsDynamicEnumOptions,
          })}
        />
      </>
    );
  }

  return (
    <FormTextFieldInput
      label={label}
      placeholder={t`Enter value`}
      defaultValue={isDefined(inputValue) ? `${inputValue}` : ''}
      readonly={readonly}
      onChange={onChange}
      VariablePicker={VariablePicker}
      multiline={schemaProperty?.multiline ?? false}
    />
  );
};
