import { useObjectMetadataItems } from '@/object-metadata/hooks/useObjectMetadataItems';
import { FormArrayFieldInput } from '@/object-record/record-field/ui/form-types/components/FormArrayFieldInput';
import { FormBooleanFieldInput } from '@/object-record/record-field/ui/form-types/components/FormBooleanFieldInput';
import { FormMultiRecordPicker } from '@/object-record/record-field/ui/form-types/components/FormMultiRecordPicker';
import { FormMultiSelectFieldInput } from '@/object-record/record-field/ui/form-types/components/FormMultiSelectFieldInput';
import { FormNumberFieldInput } from '@/object-record/record-field/ui/form-types/components/FormNumberFieldInput';
import { FormSelectFieldInput } from '@/object-record/record-field/ui/form-types/components/FormSelectFieldInput';
import { FormSingleRecordPicker } from '@/object-record/record-field/ui/form-types/components/FormSingleRecordPicker';
import { FormTextFieldInput } from '@/object-record/record-field/ui/form-types/components/FormTextFieldInput';
import { type VariablePickerComponent } from '@/ui/input/types/VariablePickerComponent';
import { type FieldArrayValue } from '@/object-record/record-field/ui/types/FieldMetadata';
import { getWorkflowCodeFieldsEnumArraySelectOptions } from '@/workflow/workflow-steps/workflow-actions/code-action/utils/getWorkflowCodeFieldsEnumArraySelectOptions';
import { getWorkflowCodeFieldsEnumSelectOptions } from '@/workflow/workflow-steps/workflow-actions/code-action/utils/getWorkflowCodeFieldsEnumSelectOptions';
import { WorkflowEditActionConnectionFieldInput } from '@/workflow/workflow-steps/workflow-actions/code-action/components/WorkflowEditActionConnectionFieldInput';
import { getWorkflowCodeFieldsLeafKind } from '@/workflow/workflow-steps/workflow-actions/code-action/utils/getWorkflowCodeFieldsLeafKind';
import {
  isBoolean,
  isNonEmptyArray,
  isNonEmptyString,
  isNull,
  isNumber,
  isString,
} from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';
import {
  type InputSchemaProperty,
  isStandaloneVariableString,
} from 'twenty-shared/workflow';
import { useLingui } from '@lingui/react/macro';

type WorkflowEditActionCodeFieldLeafProps = {
  label: string;
  inputValue: unknown;
  schemaProperty?: InputSchemaProperty;
  readonly?: boolean;
  onChange: (value: unknown) => void;
  VariablePicker?: VariablePickerComponent;
  applicationId?: string;
};

export const WorkflowEditActionCodeFieldLeaf = ({
  label,
  inputValue,
  schemaProperty,
  readonly,
  onChange,
  VariablePicker,
  applicationId,
}: WorkflowEditActionCodeFieldLeafProps) => {
  const { t } = useLingui();
  const { objectMetadataItems } = useObjectMetadataItems();

  const leafKind = getWorkflowCodeFieldsLeafKind(schemaProperty);

  if (leafKind === 'connection' && isNonEmptyString(applicationId)) {
    return (
      <WorkflowEditActionConnectionFieldInput
        label={label}
        connectionId={isNonEmptyString(inputValue) ? inputValue : undefined}
        applicationId={applicationId}
        connectionProviderUniversalIdentifier={
          schemaProperty?.connectionProviderUniversalIdentifier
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
        })}
        onChange={onChange}
        readonly={readonly}
        VariablePicker={VariablePicker}
      />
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

  if (leafKind === 'enum' && isDefined(schemaProperty)) {
    const enumOptions = getWorkflowCodeFieldsEnumSelectOptions(schemaProperty);

    if (isNonEmptyArray(enumOptions)) {
      return (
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
          options={enumOptions}
        />
      );
    }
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
