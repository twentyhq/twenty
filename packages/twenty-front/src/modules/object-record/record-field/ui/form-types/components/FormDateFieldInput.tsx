import { FormDateFieldInputLayout } from '@/object-record/record-field/ui/form-types/components/FormDateFieldInputLayout';
import { useFormDateFieldDraft } from '@/object-record/record-field/ui/form-types/hooks/useFormDateFieldDraft';
import { type VariablePickerComponent } from '@/ui/input/types/VariablePickerComponent';
import { DatePicker } from '@/ui/input/components/internal/date/components/DatePicker';
import { DatePickerInput } from '@/ui/input/components/internal/date/components/DatePickerInput';
import { useUserTimezone } from '@/ui/input/components/internal/date/hooks/useUserTimezone';
import { type FormFieldInputVariant } from '@/ui/input/types/FormFieldInputVariant';

import { isStandaloneVariableString } from 'twenty-shared/workflow';
import { styled } from '@linaria/react';
import { Temporal } from 'temporal-polyfill';
import { isDefined } from 'twenty-shared/utils';
import { doNotTranslate } from 'twenty-shared/i18n';
import { themeCssVariables } from 'twenty-ui/theme';

const FORM_DATE_FIELD_PICKER_CLICK_OUTSIDE_ID =
  'form-date-field-picker-floating';

const StyledDateInputTextContainer = styled.div<{ isReadonly?: boolean }>`
  align-items: center;
  display: flex;
  flex: 1;
  min-width: 0;
  pointer-events: ${({ isReadonly }) => (isReadonly ? 'none' : 'auto')};
  user-select: ${({ isReadonly }) => (isReadonly ? 'none' : 'auto')};
  width: 100%;

  & input {
    color: ${({ isReadonly }) =>
      isReadonly
        ? themeCssVariables.font.color.light
        : themeCssVariables.font.color.primary};
  }
`;

type FormDateFieldInputProps = {
  label?: string;
  defaultValue: string | undefined;
  onChange: (value: string | null) => void;
  placeholder?: string;
  VariablePicker?: VariablePickerComponent;
  readonly?: boolean;
  variant?: FormFieldInputVariant;
};

export const FormDateFieldInput = ({
  label,
  defaultValue,
  onChange,
  VariablePicker,
  readonly,
  variant = 'default',
}: FormDateFieldInputProps) => {
  const draft = useFormDateFieldDraft<string>({
    defaultValue,
    initialStaticValue: defaultValue ?? null,
    onChange,
    formatDraftDate: (date) => date,
    formatPersistedDate: (date) => date,
    listenerIdPrefix: 'FormDateFieldInputBase',
    pickerClickOutsideId: FORM_DATE_FIELD_PICKER_CLICK_OUTSIDE_ID,
  });
  const { instanceId, draftValue } = draft;

  const { userTimezone } = useUserTimezone();

  const isVariable = Boolean(isStandaloneVariableString(defaultValue));

  const plainDateValueFromProps =
    isVariable ||
    !isDefined(defaultValue) ||
    defaultValue === '' ||
    defaultValue === 'null'
      ? null
      : // Date and time syntax must stay stable across locales.
        defaultValue.includes(doNotTranslate('T'))
        ? Temporal.Instant.from(defaultValue)
            .toZonedDateTimeISO(userTimezone)
            .toPlainDate()
            .toString()
        : Temporal.PlainDate.from(defaultValue).toString();

  const plainDateValue =
    draftValue.type === 'static' ? draftValue.value : plainDateValueFromProps;

  return (
    <FormDateFieldInputLayout
      draft={draft}
      label={label}
      readonly={readonly}
      variant={variant}
      VariablePicker={VariablePicker}
      pickerClickOutsideId={FORM_DATE_FIELD_PICKER_CLICK_OUTSIDE_ID}
      isPickerVisible={draft.isPickerOpen && !readonly}
      input={
        <StyledDateInputTextContainer
          isReadonly={readonly}
          onPointerDownCapture={readonly ? undefined : draft.openPicker}
        >
          <DatePickerInput
            date={plainDateValue}
            onChange={draft.handleInputChange}
            readonly={readonly}
            variant={variant}
          />
        </StyledDateInputTextContainer>
      }
      picker={
        <DatePicker
          instanceId={instanceId}
          plainDateString={plainDateValue}
          onChange={draft.handlePickerChange}
          onClose={draft.handlePickerSelect}
          onClear={draft.clearDate}
          hideHeaderInput
        />
      }
    />
  );
};
