import { useLingui } from '@lingui/react/macro';
import { FilterChip } from 'twenty-ui/components/input';

import { useRecordFilterChipInputFocus } from '@/object-record/record-filter/hooks/useRecordFilterChipInputFocus';
import { useRecordFilterValueInput } from '@/object-record/record-filter/hooks/useRecordFilterValueInput';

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
  const { takeKeyboardFocus, releaseKeyboardFocus, handleKeyDown } =
    useRecordFilterChipInputFocus(id);

  const isNumber = type === 'number';
  const { displayedValue, handleValueChange, startEditing, stopEditing } =
    useRecordFilterValueInput({ isNumber, value, onValueChange });

  const handleFocus = () => {
    startEditing();
    takeKeyboardFocus();
    onFocus?.();
  };

  const handleBlur = () => {
    stopEditing();
    releaseKeyboardFocus();
  };

  return (
    <FilterChip.Input
      id={id}
      aria-label={t`${label} value`}
      placeholder={t`Value`}
      type={isNumber ? 'text' : type}
      inputMode={isNumber ? 'decimal' : undefined}
      value={displayedValue}
      autoFocus={autoFocus}
      onValueChange={handleValueChange}
      onKeyDown={handleKeyDown}
      onFocus={handleFocus}
      onBlur={handleBlur}
    />
  );
};
