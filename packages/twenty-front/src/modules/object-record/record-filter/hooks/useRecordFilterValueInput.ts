import { useState } from 'react';
import { flushSync } from 'react-dom';
import { isDefined } from 'twenty-shared/utils';

import { useNumberFormat } from '@/localization/hooks/useNumberFormat';
import { getSeparatorsForNumberFormat } from '@/localization/utils/getSeparatorsForNumberFormat';
import { getFormattedRecordFilterNumberValue } from '@/object-record/record-filter/utils/getFormattedRecordFilterNumberValue';
import { parseLocalizedNumberInput } from '@/object-record/record-filter/utils/parseLocalizedNumberInput';

export const useRecordFilterValueInput = ({
  isNumber,
  value,
  onValueChange,
}: {
  isNumber: boolean;
  value: string;
  onValueChange: (value: string) => void;
}) => {
  const { formatNumber, numberFormat } = useNumberFormat();
  const [numberDraft, setNumberDraft] = useState<{
    text: string;
    value: string;
  } | null>(null);
  const [previousValue, setPreviousValue] = useState(value);

  const separators = getSeparatorsForNumberFormat(numberFormat);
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

  const startEditing = () => {
    if (isDefined(formattedNumber)) {
      flushSync(startNumberDraft);
    } else if (isNumber) {
      startNumberDraft();
    }
  };

  const stopEditing = () => setNumberDraft(null);

  return {
    displayedValue: numberDraft?.text ?? formattedNumber ?? value,
    handleValueChange,
    startEditing,
    stopEditing,
  };
};
