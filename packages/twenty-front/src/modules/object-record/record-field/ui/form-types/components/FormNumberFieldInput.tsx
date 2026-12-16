import { useNumberFormat } from '@/localization/hooks/useNumberFormat';
import { normalizeLocalizedNumberText } from '@/localization/utils/normalizeLocalizedNumberText';
import { FormFieldInputContainer } from '@/ui/input/components/FormFieldInputContainer';
import { FormFieldInputInnerContainer } from '@/object-record/record-field/ui/form-types/components/FormFieldInputInnerContainer';
import { FormFieldInputRowContainer } from '@/object-record/record-field/ui/form-types/components/FormFieldInputRowContainer';
import { VariableChipStandalone } from '@/object-record/record-field/ui/form-types/components/VariableChipStandalone';
import { type VariablePickerComponent } from '@/ui/input/types/VariablePickerComponent';
import { StyledTextInput } from '@/ui/field/input/components/TextInput';
import { Field } from 'twenty-ui/primitives/input';
import { isStandaloneVariableString } from 'twenty-shared/workflow';
import isEmpty from 'lodash.isempty';
import { useId, useState } from 'react';
import { isDefined } from 'twenty-shared/utils';
import {
  canBeCastAsNumberOrNull,
  castAsNumberOrNull,
} from '~/utils/cast-as-number-or-null';
import { useLingui } from '@lingui/react/macro';

type FormNumberFieldInputProps = {
  label?: string;
  defaultValue: number | string | undefined;
  onChange: (value: number | null | string) => void;
  onBlur?: () => void;
  VariablePicker?: VariablePickerComponent;
  hint?: string;
  readonly?: boolean;
  placeholder?: string;
  error?: string;
  onError?: (error: string | undefined) => void;
};

type FormNumberFieldInputValue =
  | {
      type: 'static';
      value: string;
    }
  | {
      type: 'variable';
      value: string;
    };

export const FormNumberFieldInput = ({
  label,
  placeholder,
  defaultValue,
  onChange,
  onError,
  onBlur,
  VariablePicker,
  hint,
  readonly,
  error: errorFromProps,
}: FormNumberFieldInputProps) => {
  const { t } = useLingui();
  const { numberFormat } = useNumberFormat();
  const instanceId = useId();
  const [errorMessage, setErrorMessage] = useState<string | undefined>(
    undefined,
  );

  const draftValue: FormNumberFieldInputValue = isStandaloneVariableString(
    defaultValue,
  )
    ? {
        type: 'variable',
        value: defaultValue,
      }
    : {
        type: 'static',
        value: isDefined(defaultValue) ? String(defaultValue) : '',
      };

  const [inputText, setInputText] = useState(draftValue.value);
  const [previousDraftText, setPreviousDraftText] = useState(draftValue.value);

  const normalizedInputText = normalizeLocalizedNumberText({
    text: inputText.trim(),
    numberFormat,
  });
  const isInputTextShowingDraftValue =
    canBeCastAsNumberOrNull(normalizedInputText) &&
    String(castAsNumberOrNull(normalizedInputText) ?? '') === draftValue.value;

  if (previousDraftText !== draftValue.value) {
    setPreviousDraftText(draftValue.value);

    if (!isInputTextShowingDraftValue) {
      setInputText(draftValue.value);
    }
  }

  const persistNumber = (newText: string) => {
    const newValue = normalizeLocalizedNumberText({
      text: newText,
      numberFormat,
    });

    if (!canBeCastAsNumberOrNull(newValue)) {
      setErrorMessage(t`Invalid number`);
      onError?.(t`Invalid number`);
      return;
    }

    setErrorMessage(undefined);
    onError?.(undefined);

    const castedValue = castAsNumberOrNull(newValue);

    onChange(castedValue);
  };

  const handleChange = (newText: string) => {
    setInputText(newText);
    persistNumber(newText.trim());
  };

  const handleUnlinkVariable = () => {
    onChange(null);
  };

  const handleVariableTagInsert = (variableName: string) => {
    onChange(variableName);
  };

  const error = errorMessage ?? errorFromProps;

  return (
    <FormFieldInputContainer>
      {label ? <Field.Label htmlFor={instanceId}>{label}</Field.Label> : null}

      <FormFieldInputRowContainer>
        <FormFieldInputInnerContainer
          formFieldInputInstanceId={instanceId}
          hasRightElement={isDefined(VariablePicker) && !readonly}
          onBlur={onBlur}
        >
          {draftValue.type === 'static' ? (
            <StyledTextInput
              id={instanceId}
              autoComplete="off"
              placeholder={
                isDefined(placeholder) && !isEmpty(placeholder)
                  ? placeholder
                  : t`Enter a number`
              }
              value={inputText}
              onChange={(event) => handleChange(event.target.value)}
              disabled={readonly}
            />
          ) : (
            <VariableChipStandalone
              rawVariableName={draftValue.value}
              onRemove={readonly ? undefined : handleUnlinkVariable}
            />
          )}
        </FormFieldInputInnerContainer>

        {VariablePicker && !readonly ? (
          <VariablePicker
            instanceId={instanceId}
            onVariableSelect={handleVariableTagInsert}
          />
        ) : null}
      </FormFieldInputRowContainer>

      {hint ? <Field.Description>{hint}</Field.Description> : null}
      {error && (
        <Field.Error match role="alert">
          {error}
        </Field.Error>
      )}
    </FormFieldInputContainer>
  );
};
