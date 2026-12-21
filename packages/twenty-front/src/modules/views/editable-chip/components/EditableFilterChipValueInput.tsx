import { useLingui } from '@lingui/react/macro';
import { useState } from 'react';
import { flushSync } from 'react-dom';
import { isDefined } from 'twenty-shared/utils';
import { FilterChip } from 'twenty-ui/components/input';

import { useNumberFormat } from '@/localization/hooks/useNumberFormat';
import { getSeparatorsForNumberFormat } from '@/localization/utils/getSeparatorsForNumberFormat';
import { useUpsertRecordFilter } from '@/object-record/record-filter/hooks/useUpsertRecordFilter';
import { useRecordFilterChipInputFocus } from '@/object-record/record-filter/hooks/useRecordFilterChipInputFocus';
import { type RecordFilter } from '@/object-record/record-filter/types/RecordFilter';
import { getEditableChipValueInputId } from '@/views/editable-chip/utils/getEditableChipValueInputId';
import { getFormattedRecordFilterNumberValue } from '@/views/editable-chip/utils/getFormattedRecordFilterNumberValue';
import { parseLocalizedNumberInput } from '@/views/editable-chip/utils/parseLocalizedNumberInput';

type EditableFilterChipValueInputProps = {
  recordFilter: RecordFilter;
  onFocus?: () => void;
  onBlur?: () => void;
};

export const EditableFilterChipValueInput = ({
  recordFilter,
  onFocus,
  onBlur,
}: EditableFilterChipValueInputProps) => {
  const { t } = useLingui();
  const { upsertRecordFilter } = useUpsertRecordFilter();
  const { formatNumber, numberFormat } = useNumberFormat();
  const valueInputId = getEditableChipValueInputId({
    recordFilterId: recordFilter.id,
  });
  const { takeKeyboardFocus, releaseKeyboardFocus, handleKeyDown } =
    useRecordFilterChipInputFocus(valueInputId);
  const [numberDraft, setNumberDraft] = useState<string | null>(null);

  const separators = getSeparatorsForNumberFormat(numberFormat);
  const isLocalizedNumber =
    recordFilter.type === 'NUMBER' || recordFilter.type === 'CURRENCY';

  const formattedValue = getFormattedRecordFilterNumberValue({
    recordFilter,
    formatNumber,
  });

  const updateValue = (value: string) => {
    upsertRecordFilter({ ...recordFilter, value, displayValue: value });
  };

  const handleValueChange = (text: string) => {
    if (!isLocalizedNumber) {
      updateValue(text);
      return;
    }

    const parsedText = parseLocalizedNumberInput(text, separators);

    if (!isDefined(parsedText)) {
      return;
    }

    setNumberDraft(text);
    updateValue(/\d/.test(parsedText) ? parsedText.replace(/\.$/, '') : '');
  };

  const handleFocus = () => {
    const startEditing = () =>
      setNumberDraft(recordFilter.value.replace('.', separators.radix));

    if (isDefined(formattedValue)) {
      flushSync(startEditing);
    } else if (isLocalizedNumber) {
      startEditing();
    }

    takeKeyboardFocus();
    onFocus?.();
  };

  const handleBlur = () => {
    setNumberDraft(null);
    releaseKeyboardFocus();
    onBlur?.();
  };

  return (
    <FilterChip.Input
      id={valueInputId}
      aria-label={t`${recordFilter.label} value`}
      placeholder={t`Value`}
      type={recordFilter.type === 'PHONES' ? 'number' : 'text'}
      inputMode={isLocalizedNumber ? 'decimal' : undefined}
      value={numberDraft ?? formattedValue ?? recordFilter.value}
      autoFocus={recordFilter.value === ''}
      onValueChange={handleValueChange}
      onKeyDown={handleKeyDown}
      onFocus={handleFocus}
      onBlur={handleBlur}
    />
  );
};
