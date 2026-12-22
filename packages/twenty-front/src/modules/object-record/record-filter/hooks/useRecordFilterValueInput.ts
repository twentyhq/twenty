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

  const separators = getSeparatorsForNumberFormat(numberFormat);
  const editableNumber = value.replace('.', separators.radix);
  const formattedNumber = isNumber
    ? getFormattedRecordFilterNumberValue({ value, formatNumber })
    : undefined;

  const getDisplayedValue = () => {
    if (!isDefined(numberDraft)) {
      return formattedNumber ?? value;
    }

    // The chip's reset button changes the value without blurring the input
    return numberDraft.value === value ? numberDraft.text : editableNumber;
  };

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
    const startDraft = () => setNumberDraft({ text: editableNumber, value });

    if (isDefined(formattedNumber)) {
      flushSync(startDraft);
    } else if (isNumber) {
      startDraft();
    }
  };

  const stopEditing = () => setNumberDraft(null);

  return {
    displayedValue: getDisplayedValue(),
    handleValueChange,
    startEditing,
    stopEditing,
  };
};
