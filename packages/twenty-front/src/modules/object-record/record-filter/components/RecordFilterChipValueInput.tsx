import { useLingui } from '@lingui/react/macro';
import { useState } from 'react';
import { flushSync } from 'react-dom';
import { isDefined } from 'twenty-shared/utils';
import { FilterChip } from 'twenty-ui/components/input';

import { useNumberFormat } from '@/localization/hooks/useNumberFormat';
import { getSeparatorsForNumberFormat } from '@/localization/utils/getSeparatorsForNumberFormat';
import { useRecordFilterChipInputFocus } from '@/object-record/record-filter/hooks/useRecordFilterChipInputFocus';
import { getFormattedRecordFilterNumberValue } from '@/object-record/record-filter/utils/getFormattedRecordFilterNumberValue';
import { parseLocalizedNumberInput } from '@/object-record/record-filter/utils/parseLocalizedNumberInput';

type RecordFilterChipValueInputProps = {
  id: string;
  type: 'text' | 'tel' | 'number';
  label: string;
  value: string;
  autoFocus?: boolean;
  onValueChange: (value: string) => void;
  onFocus?: () => void;
};

export const RecordFilterChipValueInput = ({
  id,
  type,
  label,
  value,
  autoFocus,
  onValueChange,
  onFocus,
}: RecordFilterChipValueInputProps) => {
  const { t } = useLingui();
  const { formatNumber, numberFormat } = useNumberFormat();
  const { takeKeyboardFocus, releaseKeyboardFocus, handleKeyDown } =
    useRecordFilterChipInputFocus(id);
  const [numberDraft, setNumberDraft] = useState<{
    text: string;
    value: string;
  } | null>(null);
  const [previousValue, setPreviousValue] = useState(value);

  const separators = getSeparatorsForNumberFormat(numberFormat);
  const isNumber = type === 'number';
  const formattedNumber = isNumber
    ? getFormattedRecordFilterNumberValue({ value, formatNumber })
    : undefined;

  const startNumberDraft = () =>
    setNumberDraft({ text: value.replace('.', separators.radix), value });

  if (value !== previousValue) {
    setPreviousValue(value);

    if (isDefined(numberDraft) && numberDraft.value !== value) {
      startNumberDraft();
    }
  }

  const handleValueChange = (text: string) => {
    if (!isNumber) {
      onValueChange(text);
      return;
    }

    const parsedText = parseLocalizedNumberInput(text, separators);

    if (!isDefined(parsedText)) {
      return;
    }

    const newValue = /\d/.test(parsedText) ? parsedText.replace(/\.$/, '') : '';

    setNumberDraft({ text, value: newValue });
    onValueChange(newValue);
  };

  const handleFocus = () => {
    if (isDefined(formattedNumber)) {
      flushSync(startNumberDraft);
    } else if (isNumber) {
      startNumberDraft();
    }

    takeKeyboardFocus();
    onFocus?.();
  };

  const handleBlur = () => {
    setNumberDraft(null);
    releaseKeyboardFocus();
  };

  return (
    <FilterChip.Input
      id={id}
      aria-label={t`${label} value`}
      placeholder={t`Value`}
      type={isNumber ? 'text' : type}
      inputMode={isNumber ? 'decimal' : undefined}
      value={numberDraft?.text ?? formattedNumber ?? value}
      autoFocus={autoFocus}
      onValueChange={handleValueChange}
      onKeyDown={handleKeyDown}
      onFocus={handleFocus}
      onBlur={handleBlur}
    />
  );
};
