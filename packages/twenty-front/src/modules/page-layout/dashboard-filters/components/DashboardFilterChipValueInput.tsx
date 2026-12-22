import { useLingui } from '@lingui/react/macro';
import { FilterChip } from 'twenty-ui/components/input';

import { useRecordFilterChipInputFocus } from '@/object-record/record-filter/hooks/useRecordFilterChipInputFocus';

type DashboardFilterChipValueInputProps = {
  id: string;
  type: 'text' | 'number';
  label: string;
  value: string;
  onValueChange: (value: string) => void;
};

export const DashboardFilterChipValueInput = ({
  id,
  type,
  label,
  value,
  onValueChange,
}: DashboardFilterChipValueInputProps) => {
  const { t } = useLingui();
  const { takeKeyboardFocus, releaseKeyboardFocus, handleKeyDown } =
    useRecordFilterChipInputFocus(id);

  return (
    <FilterChip.Input
      id={id}
      type={type}
      aria-label={t`${label} value`}
      placeholder={t`Value`}
      value={value}
      onValueChange={onValueChange}
      onKeyDown={handleKeyDown}
      onFocus={takeKeyboardFocus}
      onBlur={releaseKeyboardFocus}
    />
  );
};
