import { FormFieldInputInnerContainer } from '@/object-record/record-field/ui/form-types/components/FormFieldInputInnerContainer';
import { FormFieldInputRowContainer } from '@/object-record/record-field/ui/form-types/components/FormFieldInputRowContainer';
import { VariableChipStandalone } from '@/object-record/record-field/ui/form-types/components/VariableChipStandalone';
import { type VariablePickerComponent } from '@/ui/input/types/VariablePickerComponent';
import { FormFieldInputContainer } from '@/ui/input/components/FormFieldInputContainer';
import { Select } from '@/ui/input/components/Select';
import { type SelectCallToActionButton } from '@/ui/input/types/SelectCallToActionButton';
import { GenericDropdownContentWidth } from '@/ui/layout/dropdown/constants/GenericDropdownContentWidth';
import { useRemoveFocusItemFromFocusStackById } from '@/ui/utilities/focus/hooks/useRemoveFocusItemFromFocusStackById';
import { useHotkeysOnFocusedElement } from '@/ui/utilities/hotkey/hooks/useHotkeysOnFocusedElement';
import { isNonEmptyString } from '@sniptt/guards';
import { useId, useState } from 'react';
import { Key } from 'ts-key-enum';
import { isDefined } from 'twenty-shared/utils';
import { doNotTranslate } from 'twenty-shared/i18n';
import { isStandaloneVariableString } from 'twenty-shared/workflow';
import { IconCircleOff } from 'twenty-ui/icon';
import { Field, type SelectOption } from 'twenty-ui/primitives/input';
import { useTheme } from 'twenty-ui/theme';
import { useLingui } from '@lingui/react/macro';
import { type VariableSelection } from '@/ui/input/types/VariableSelection';

type FormSelectFieldInputProps = {
  label?: string;
  hint?: string;
  defaultValue: string | undefined;
  onChange: (value: string | null) => void;
  VariablePicker?: VariablePickerComponent;
  options: SelectOption[];
  readonly?: boolean;
  isNullable?: boolean;
  callToActionButton?: SelectCallToActionButton;
  placeholder?: string;
};

export const FormSelectFieldInput = ({
  label,
  hint,
  defaultValue,
  onChange,
  VariablePicker,
  options,
  readonly,
  isNullable,
  callToActionButton,
  placeholder,
}: FormSelectFieldInputProps) => {
  const { t } = useLingui();
  const theme = useTheme();
  const instanceId = useId();

  const { removeFocusItemFromFocusStackById } =
    useRemoveFocusItemFromFocusStackById();

  const [draftValue, setDraftValue] = useState<
    | {
        type: 'static';
        value: string;
        editingMode: 'view' | 'edit';
      }
    | {
        type: 'variable';
        value: string;
      }
  >(
    isStandaloneVariableString(defaultValue)
      ? {
          type: 'variable',
          value: defaultValue,
        }
      : {
          type: 'static',
          value: isDefined(defaultValue) ? String(defaultValue) : '',
          editingMode: 'view',
        },
  );

  const onSelect = (selectedValue: string) => {
    setDraftValue({
      type: 'static',
      value: selectedValue,
      editingMode: 'view',
    });

    removeFocusItemFromFocusStackById({ focusId: instanceId });

    onChange(isNonEmptyString(selectedValue) ? selectedValue : null);
  };

  const onCancel = () => {
    if (draftValue.type !== 'static') {
      throw new Error(
        doNotTranslate('Can only be called when editing a static value'),
      );
    }

    setDraftValue({
      ...draftValue,
      editingMode: 'view',
    });

    removeFocusItemFromFocusStackById({ focusId: instanceId });
  };

  const emptyOption: SelectOption = {
    label: label ? t`No ${label}` : t`No value`,
    value: '',
    Icon: IconCircleOff,
  };

  const optionsWithEmptyOption =
    isNullable || options.length === 0 ? [emptyOption, ...options] : options;

  const isEmptyValueShownAsPlaceholder =
    isDefined(placeholder) && draftValue.value === '';

  const selectedOption = isEmptyValueShownAsPlaceholder
    ? undefined
    : optionsWithEmptyOption.find(
        (option) => option.value === draftValue.value,
      );

  const handleUnlinkVariable = () => {
    setDraftValue({
      type: 'static',
      value: '',
      editingMode: 'view',
    });

    onChange(null);
  };

  const handleVariableTagInsert = ({
    rawVariableName,
  }: Pick<VariableSelection, 'rawVariableName'>) => {
    setDraftValue({
      type: 'variable',
      value: rawVariableName,
    });

    onChange(rawVariableName);
  };

  useHotkeysOnFocusedElement({
    keys: Key.Escape,
    callback: onCancel,
    focusId: instanceId,
    dependencies: [onCancel],
  });

  return (
    <FormFieldInputContainer>
      {label ? <Field.Label>{label}</Field.Label> : null}

      <FormFieldInputRowContainer>
        {draftValue.type === 'static' ? (
          <Select
            dropdownId={`${instanceId}-select-display`}
            options={optionsWithEmptyOption}
            value={selectedOption?.value}
            emptyOption={
              isDefined(placeholder)
                ? { label: placeholder, value: '' }
                : undefined
            }
            onChange={onSelect}
            callToActionButton={callToActionButton}
            fullWidth
            renderAsTag
            hasRightElement={isDefined(VariablePicker) && !readonly}
            withSearchInput
            disabled={readonly}
            dropdownWidth={GenericDropdownContentWidth.ExtraLarge}
            dropdownSideOffset={parseInt(theme.spacing[1], 10)}
          />
        ) : (
          <FormFieldInputInnerContainer
            formFieldInputInstanceId={instanceId}
            hasRightElement={isDefined(VariablePicker) && !readonly}
          >
            <VariableChipStandalone
              rawVariableName={draftValue.value}
              onRemove={readonly ? undefined : handleUnlinkVariable}
            />
          </FormFieldInputInnerContainer>
        )}

        {isDefined(VariablePicker) && !readonly && (
          <VariablePicker
            instanceId={instanceId}
            onVariableSelect={handleVariableTagInsert}
          />
        )}
      </FormFieldInputRowContainer>
      {hint && <Field.Description>{hint}</Field.Description>}
    </FormFieldInputContainer>
  );
};
