import { SettingsRow } from 'twenty-ui/components/settings';

type TriggerSwitchFieldProps = {
  label: string;
  description?: string;
  isChecked: boolean;
  onCheckedChange: (isChecked: boolean) => void;
  isReadOnly: boolean;
};

export const TriggerSwitchField = ({
  label,
  description,
  isChecked,
  onCheckedChange,
  isReadOnly,
}: TriggerSwitchFieldProps) => (
  <SettingsRow
    checked={isChecked}
    onCheckedChange={onCheckedChange}
    disabled={isReadOnly}
    description={description}
  >
    {label}
  </SettingsRow>
);
