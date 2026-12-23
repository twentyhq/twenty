import { useLingui } from '@lingui/react/macro';
import { isDefined } from 'twenty-shared/utils';

import { FormNumberFieldInput } from '@/object-record/record-field/ui/form-types/components/FormNumberFieldInput';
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

  if (type === 'number') {
    return (
      <FormNumberFieldInput
        defaultValue={value}
        placeholder={t`Value`}
        onChange={(newValue) =>
          onValueChange(isDefined(newValue) ? String(newValue) : '')
        }
      />
    );
  }

  return (
    <SettingsTextInput
      instanceId={id}
      id={id}
      value={value}
      placeholder={t`Value`}
      aria-label={t`${label} value`}
      onChange={onValueChange}
    />
  );
};
