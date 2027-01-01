import { FormDateFieldInputLayout } from '@/object-record/record-field/ui/form-types/components/FormDateFieldInputLayout';
import { useFormDateFieldDraft } from '@/object-record/record-field/ui/form-types/hooks/useFormDateFieldDraft';
import { type VariablePickerComponent } from '@/ui/input/types/VariablePickerComponent';
import { DateTimePicker } from '@/ui/input/components/internal/date/components/DateTimePicker';
import { DateTimePickerInput } from '@/ui/input/components/internal/date/components/DateTimePickerInput';
import { useUserTimezone } from '@/ui/input/components/internal/date/hooks/useUserTimezone';
import { type FormFieldInputVariant } from '@/ui/input/types/FormFieldInputVariant';

import { ParentClickOutsideIdContext } from '@/ui/utilities/pointer-event/contexts/ParentClickOutsideIdContext';

import { isStandaloneVariableString } from 'twenty-shared/workflow';
import { styled } from '@linaria/react';
import { Temporal } from 'temporal-polyfill';
import { isDefined } from 'twenty-shared/utils';
import { doNotTranslate } from 'twenty-shared/i18n';

const FORM_DATE_TIME_FIELD_PICKER_CLICK_OUTSIDE_ID =
  'form-date-time-field-picker-floating';

const StyledDateInputTextContainer = styled.div<{ isReadonly?: boolean }>`
  align-items: center;
  display: flex;
  flex: 1;
  min-width: 0;
  pointer-events: ${({ isReadonly }) => (isReadonly ? 'none' : 'auto')};
  user-select: ${({ isReadonly }) => (isReadonly ? 'none' : 'auto')};
  width: 100%;
`;

type FormDateTimeFieldInputProps = {
  label?: string;
  defaultValue: string | undefined;
  onChange: (value: string | null) => void;
  placeholder?: string;
  VariablePicker?: VariablePickerComponent;
  readonly?: boolean;
  timeZone?: string;
  variant?: FormFieldInputVariant;
};

export const FormDateTimeFieldInput = ({
  label,
  defaultValue,
  onChange,
  VariablePicker,
  readonly,
  timeZone,
  variant = 'default',
}: FormDateTimeFieldInputProps) => {
  const draft = useFormDateFieldDraft<Temporal.ZonedDateTime>({
    defaultValue,
    initialStaticValue: defaultValue !== 'null' ? (defaultValue ?? null) : null,
    onChange,
    formatDraftDate: (date) => date.toPlainDate().toString(),
    formatPersistedDate: (date) => date.toInstant().toString(),
    listenerIdPrefix: 'FormDateTimeFieldInputBase',
    pickerClickOutsideId: FORM_DATE_TIME_FIELD_PICKER_CLICK_OUTSIDE_ID,
  });

  const { userTimezone } = useUserTimezone();

  const isVariable = Boolean(isStandaloneVariableString(defaultValue));

  const dateValue =
    isVariable ||
    !isDefined(defaultValue) ||
    defaultValue === 'null' ||
    defaultValue === ''
      ? null
      : // Date and time syntax must stay stable across locales.
        defaultValue.includes(doNotTranslate('T'))
        ? Temporal.Instant.from(defaultValue).toZonedDateTimeISO(
            timeZone ?? userTimezone,
          )
        : Temporal.PlainDate.from(defaultValue).toZonedDateTime(
            timeZone ?? userTimezone,
          );

  return (
    <FormDateFieldInputLayout
      draft={draft}
      label={label}
      readonly={readonly}
      variant={variant}
      VariablePicker={VariablePicker}
      pickerClickOutsideId={FORM_DATE_TIME_FIELD_PICKER_CLICK_OUTSIDE_ID}
      isPickerVisible={draft.isPickerOpen}
      input={
        <StyledDateInputTextContainer
          isReadonly={readonly}
          onPointerDownCapture={draft.openPicker}
        >
          <DateTimePickerInput
            date={dateValue}
            onChange={draft.handleInputChange}
            onFocus={draft.openPicker}
            readonly={readonly}
            timeZone={timeZone}
            variant={variant}
          />
        </StyledDateInputTextContainer>
      }
      picker={
        <ParentClickOutsideIdContext.Provider
          value={FORM_DATE_TIME_FIELD_PICKER_CLICK_OUTSIDE_ID}
        >
          <DateTimePicker
            instanceId={draft.instanceId}
            date={dateValue}
            onChange={draft.handlePickerChange}
            onClose={draft.handlePickerSelect}
            onClear={draft.clearDate}
            hideHeaderInput
            timeZone={timeZone}
          />
        </ParentClickOutsideIdContext.Provider>
      }
    />
  );
};
