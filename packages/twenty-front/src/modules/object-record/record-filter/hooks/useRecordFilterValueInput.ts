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
  const [numberDraft, setNumberDraft] = useState<string | null>(null);

  const separators = getSeparatorsForNumberFormat(numberFormat);
  const formattedNumber = isNumber
    ? getFormattedRecordFilterNumberValue({ value, formatNumber })
    : undefined;

  const handleValueChange = (text: string) => {
    if (!isNumber) {
      onValueChange(text);
      return;
    }

    const parsedText = parseLocalizedNumberInput(text, separators);

    if (!isDefined(parsedText)) {
      return;
    }

    setNumberDraft(text);
    onValueChange(/\d/.test(parsedText) ? parsedText.replace(/\.$/, '') : '');
  };

  const startEditing = () => {
    const startDraft = () =>
      setNumberDraft(value.replace('.', separators.radix));

    if (isDefined(formattedNumber)) {
      flushSync(startDraft);
    } else if (isNumber) {
      startDraft();
    }
  };

  const stopEditing = () => setNumberDraft(null);

  return {
    displayedValue: numberDraft ?? formattedNumber ?? value,
    handleValueChange,
    startEditing,
    stopEditing,
  };
};
