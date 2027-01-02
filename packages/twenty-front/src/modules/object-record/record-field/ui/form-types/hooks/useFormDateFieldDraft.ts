import { useIsDatePickerDropdownOpen } from '@/ui/input/components/internal/date/hooks/useIsDatePickerDropdownOpen';
import { useHotkeysOnFocusedElement } from '@/ui/utilities/hotkey/hooks/useHotkeysOnFocusedElement';
import { useListenClickOutside } from '@/ui/utilities/pointer-event/hooks/useListenClickOutside';
import { autoUpdate, flip, offset, useFloating } from '@floating-ui/react';
import { useId, useRef, useState } from 'react';
import { Key } from 'ts-key-enum';
import { type Nullable } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { isStandaloneVariableString } from 'twenty-shared/workflow';

type FormDateDraftMode = 'view' | 'edit';

type FormDateDraftValue =
  | {
      type: 'static';
      value: string | null;
      mode: FormDateDraftMode;
    }
  | {
      type: 'variable';
      value: string;
    };

type UseFormDateFieldDraftArgs<TDate> = {
  defaultValue: string | undefined;
  initialStaticValue: string | null;
  onChange: (value: string | null) => void;
  formatDraftDate: (date: TDate) => string;
  formatPersistedDate: (date: TDate) => string;
  listenerIdPrefix: string;
  pickerClickOutsideId: string;
};

export const useFormDateFieldDraft = <TDate>({
  defaultValue,
  initialStaticValue,
  onChange,
  formatDraftDate,
  formatPersistedDate,
  listenerIdPrefix,
  pickerClickOutsideId,
}: UseFormDateFieldDraftArgs<TDate>) => {
  const instanceId = useId();

  const [draftValue, setDraftValue] = useState<FormDateDraftValue>(
    isStandaloneVariableString(defaultValue)
      ? { type: 'variable', value: defaultValue }
      : { type: 'static', value: initialStaticValue, mode: 'view' },
  );

  const datePickerWrapperRef = useRef<HTMLDivElement>(null);

  const isPickerOpen =
    draftValue.type === 'static' && draftValue.mode === 'edit';

  const { refs, floatingStyles } = useFloating({
    open: isPickerOpen,
    placement: 'bottom-start',
    strategy: 'fixed',
    middleware: [offset(4), flip()],
    whileElementsMounted: autoUpdate,
  });

  const { isDatePickerDropdownOpen } = useIsDatePickerDropdownOpen();

  const setPickerMode = (mode: FormDateDraftMode) => {
    setDraftValue({ type: 'static', value: draftValue.value, mode });
  };

  const closePicker = () => setPickerMode('view');

  const openPicker = () => setPickerMode('edit');

  useListenClickOutside({
    refs: [datePickerWrapperRef],
    listenerId: `${listenerIdPrefix}-${instanceId}`,
    callback: (event) => {
      if (isDatePickerDropdownOpen(instanceId)) {
        return;
      }

      event.stopImmediatePropagation();

      closePicker();
    },
    enabled: isPickerOpen,
    excludedClickOutsideIds: [pickerClickOutsideId],
  });

  useHotkeysOnFocusedElement({
    keys: [Key.Escape],
    callback: closePicker,
    focusId: instanceId,
    dependencies: [closePicker],
  });

  const saveDate = (newDate: Nullable<TDate>, mode: FormDateDraftMode) => {
    setDraftValue({
      type: 'static',
      value: isDefined(newDate) ? formatDraftDate(newDate) : null,
      mode,
    });

    onChange(isDefined(newDate) ? formatPersistedDate(newDate) : null);
  };

  const handlePickerChange = (newDate: Nullable<TDate>) =>
    saveDate(newDate, 'edit');

  const handlePickerSelect = (newDate: Nullable<TDate>) =>
    saveDate(newDate, 'view');

  const clearDate = () => saveDate(null, 'view');

  const handleInputChange = (newDate: TDate | null) => {
    if (isDefined(newDate)) {
      saveDate(newDate, 'edit');
    }
  };

  const insertVariable = (variableName: string) => {
    setDraftValue({ type: 'variable', value: variableName });

    onChange(variableName);
  };

  return {
    instanceId,
    draftValue,
    isPickerOpen,
    datePickerWrapperRef,
    refs,
    floatingStyles,
    openPicker,
    closePicker,
    clearDate,
    handlePickerChange,
    handlePickerSelect,
    handleInputChange,
    insertVariable,
  };
};
