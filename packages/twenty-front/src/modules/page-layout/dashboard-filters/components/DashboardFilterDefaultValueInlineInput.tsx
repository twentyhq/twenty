import { useLingui } from '@lingui/react/macro';

import { useRecordFilterValueInput } from '@/object-record/record-filter/hooks/useRecordFilterValueInput';
import { SettingsTextInput } from '@/ui/input/components/SettingsTextInput';

type DashboardFilterDefaultValueInlineInputProps = {
  id: string;
  type: 'text' | 'number';
  label: string;
  value: string;
  onValueChange: (value: string) => void;
};

export const DashboardFilterDefaultValueInlineInput = ({
  id,
  type,
  label,
  value,
  onValueChange,
}: DashboardFilterDefaultValueInlineInputProps) => {
  const { t } = useLingui();

  const isNumber = type === 'number';
  const { displayedValue, handleValueChange, startEditing, stopEditing } =
    useRecordFilterValueInput({ isNumber, value, onValueChange });

  return (
    <SettingsTextInput
      instanceId={id}
      id={id}
      inputMode={isNumber ? 'decimal' : undefined}
      value={displayedValue}
      placeholder={t`Value`}
      aria-label={t`${label} value`}
      onChange={handleValueChange}
      onFocus={startEditing}
      onBlur={stopEditing}
    />
  );
};
