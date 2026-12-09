import { FormFieldInputContainer } from '@/ui/input/components/FormFieldInputContainer';
import { FormFieldInputInnerContainer } from '@/object-record/record-field/ui/form-types/components/FormFieldInputInnerContainer';
import { FormFieldInputRowContainer } from '@/object-record/record-field/ui/form-types/components/FormFieldInputRowContainer';
import { VariableChipStandalone } from '@/object-record/record-field/ui/form-types/components/VariableChipStandalone';
import { type VariablePickerComponent } from '@/ui/input/types/VariablePickerComponent';
import { Field } from 'twenty-ui/primitives/input';
import { DateTimePicker } from '@/ui/input/components/internal/date/components/DateTimePicker';
import { DateTimePickerInput } from '@/ui/input/components/internal/date/components/DateTimePickerInput';
import { useIsDatePickerDropdownOpen } from '@/ui/input/components/internal/date/hooks/useIsDatePickerDropdownOpen';
import { useUserTimezone } from '@/ui/input/components/internal/date/hooks/useUserTimezone';
import { type FormFieldInputVariant } from '@/ui/input/types/FormFieldInputVariant';

import { OverlayContainer } from '@/ui/layout/overlay/components/OverlayContainer';
import { useHotkeysOnFocusedElement } from '@/ui/utilities/hotkey/hooks/useHotkeysOnFocusedElement';
import { ParentClickOutsideIdContext } from '@/ui/utilities/pointer-event/contexts/ParentClickOutsideIdContext';
import { useListenClickOutside } from '@/ui/utilities/pointer-event/hooks/useListenClickOutside';

import { isStandaloneVariableString } from 'twenty-shared/workflow';
import {
  FloatingPortal,
  autoUpdate,
  flip,
  offset,
  useFloating,
} from '@floating-ui/react';
import { styled } from '@linaria/react';
import { type ReactElement, useId, useRef, useState } from 'react';
import { Temporal } from 'temporal-polyfill';
import { Key } from 'ts-key-enum';
import { isDefined } from 'twenty-shared/utils';
import { doNotTranslate } from 'twenty-shared/i18n';
import { type Nullable } from 'twenty-shared/types';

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

const StyledDatePickerInputWrapper = styled.div`
  display: flex;
  flex: 1;
  min-width: 0;
`;

type DraftValue =
  | {
      type: 'static';
      value: string | null;
      mode: 'view' | 'edit';
    }
  | {
      type: 'variable';
      value: string;
    };

type FormDateTimeFieldInputProps = {
  label?: string;
  defaultValue: string | undefined;
  onChange: (value: string | null) => void;
  placeholder?: string;
  VariablePicker?: VariablePickerComponent;
  rightElement?: ReactElement;
  readonly?: boolean;
  timeZone?: string;
  variant?: FormFieldInputVariant;
};

export const FormDateTimeFieldInput = ({
  label,
  defaultValue,
  onChange,
  VariablePicker,
  rightElement,
  readonly,
  timeZone,
  variant = 'default',
}: FormDateTimeFieldInputProps) => {
  const instanceId = useId();

  const [draftValue, setDraftValue] = useState<DraftValue>(
    isStandaloneVariableString(defaultValue)
      ? {
          type: 'variable',
          value: defaultValue,
        }
      : {
          type: 'static',
          value: defaultValue !== 'null' ? (defaultValue ?? null) : null,
          mode: 'view',
        },
  );

  const datePickerWrapperRef = useRef<HTMLDivElement>(null);

  const displayDatePicker =
    draftValue.type === 'static' && draftValue.mode === 'edit';

  const { refs, floatingStyles } = useFloating({
    open: displayDatePicker,
    placement: 'bottom-start',
    strategy: 'fixed',
    middleware: [offset(4), flip()],
    whileElementsMounted: autoUpdate,
  });

  const persistDate = (newDate: Nullable<Temporal.ZonedDateTime>) => {
    if (!isDefined(newDate)) {
      onChange(null);
    } else {
      const newDateISO = newDate.toInstant().toString();

      onChange(newDateISO);
    }
  };

  const { isDatePickerDropdownOpen } = useIsDatePickerDropdownOpen();

  useListenClickOutside({
    refs: [datePickerWrapperRef],
    listenerId: doNotTranslate(`FormDateTimeFieldInputBase-${instanceId}`),
    callback: (event) => {
      if (isDatePickerDropdownOpen(instanceId)) {
        return;
      }

      event.stopImmediatePropagation();

      handlePickerClickOutside();
    },
    enabled: displayDatePicker,
    excludedClickOutsideIds: [FORM_DATE_TIME_FIELD_PICKER_CLICK_OUTSIDE_ID],
  });

  const handlePickerChange = (newDate: Nullable<Temporal.ZonedDateTime>) => {
    setDraftValue({
      type: 'static',
      mode: 'edit',
      value: newDate?.toPlainDate().toString() ?? null,
    });

    persistDate(newDate);
  };

  const handlePickerEnter = () => {};

  const handlePickerEscape = () => {
    setDraftValue({
      type: 'static',
      value: draftValue.value,
      mode: 'view',
    });
  };

  const handlePickerClickOutside = () => {
    setDraftValue({
      type: 'static',
      value: draftValue.value,
      mode: 'view',
    });
  };

  const handlePickerClear = () => {
    setDraftValue({
      type: 'static',
      value: null,
      mode: 'view',
    });

    persistDate(null);
  };

  const handlePickerMouseSelect = (
    newDate: Nullable<Temporal.ZonedDateTime>,
  ) => {
    setDraftValue({
      type: 'static',
      value: newDate?.toPlainDate().toString() ?? null,
      mode: 'view',
    });

    persistDate(newDate);
  };

  const handleOpenPicker = () => {
    setDraftValue({
      type: 'static',
      mode: 'edit',
      value: draftValue.value,
    });
  };

  const handleInputChange = (newDate: Temporal.ZonedDateTime | null) => {
    if (!isDefined(newDate)) {
      return;
    }

    setDraftValue({
      type: 'static',
      mode: 'edit',
      value: newDate.toPlainDate().toString(),
    });

    persistDate(newDate);
  };

  const handleVariableTagInsert = (variableName: string) => {
    setDraftValue({
      type: 'variable',
      value: variableName,
    });

    onChange(variableName);
  };

  const handleUnlinkVariable = () => {
    setDraftValue({
      type: 'static',
      value: null,
      mode: 'view',
    });

    onChange(null);
  };

  useHotkeysOnFocusedElement({
    keys: [Key.Escape],
    callback: handlePickerEscape,
    focusId: instanceId,
    dependencies: [handlePickerEscape],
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
    <FormFieldInputContainer>
      {label ? <Field.Label>{label}</Field.Label> : null}

      <FormFieldInputRowContainer>
        <StyledDatePickerInputWrapper ref={datePickerWrapperRef}>
          <FormFieldInputInnerContainer
            ref={refs.setReference}
            formFieldInputInstanceId={instanceId}
            enableGlobalEscapeHotkeysConflictingWithKeyboard={false}
            hasRightElement={
              !readonly &&
              (isDefined(rightElement) || isDefined(VariablePicker))
            }
            variant={variant}
          >
            {draftValue.type === 'static' ? (
              <StyledDateInputTextContainer
                isReadonly={readonly}
                onPointerDownCapture={handleOpenPicker}
              >
                <DateTimePickerInput
                  date={dateValue}
                  onChange={handleInputChange}
                  onFocus={handleOpenPicker}
                  readonly={readonly}
                  timeZone={timeZone}
                  variant={variant}
                />
              </StyledDateInputTextContainer>
            ) : (
              <VariableChipStandalone
                rawVariableName={draftValue.value}
                onRemove={readonly ? undefined : handleUnlinkVariable}
              />
            )}
          </FormFieldInputInnerContainer>
        </StyledDatePickerInputWrapper>
        {draftValue.type === 'static' && draftValue.mode === 'edit' ? (
          <FloatingPortal>
            <div
              data-floating-ui-viewport
              ref={refs.setFloating}
              style={floatingStyles}
              data-click-outside-id={
                FORM_DATE_TIME_FIELD_PICKER_CLICK_OUTSIDE_ID
              }
            >
              <OverlayContainer>
                <ParentClickOutsideIdContext.Provider
                  value={FORM_DATE_TIME_FIELD_PICKER_CLICK_OUTSIDE_ID}
                >
                  <DateTimePicker
                    instanceId={instanceId}
                    date={dateValue}
                    onChange={handlePickerChange}
                    onClose={handlePickerMouseSelect}
                    onEnter={handlePickerEnter}
                    onEscape={handlePickerEscape}
                    onClear={handlePickerClear}
                    hideHeaderInput
                    timeZone={timeZone}
                  />
                </ParentClickOutsideIdContext.Provider>
              </OverlayContainer>
            </div>
          </FloatingPortal>
        ) : null}
        {!readonly &&
          (rightElement ??
            (VariablePicker && (
              <VariablePicker
                instanceId={instanceId}
                onVariableSelect={handleVariableTagInsert}
              />
            )))}
      </FormFieldInputRowContainer>
    </FormFieldInputContainer>
  );
};
