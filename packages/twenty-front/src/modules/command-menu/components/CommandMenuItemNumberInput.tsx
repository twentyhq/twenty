import { CommandMenuItemTextInput } from '@/command-menu/components/CommandMenuItemTextInput';
import { type IconComponent } from 'twenty-ui/icon';
import {
  canBeCastAsNumberOrNull,
  castAsNumberOrNull,
} from '~/utils/cast-as-number-or-null';

type CommandMenuItemNumberInputProps = {
  id: string;
  label: string;
  Icon?: IconComponent;
  value: string;
  onChange: (value: number | null) => void;
  onValidate?: (value: number | null) => boolean;
  placeholder?: string;
};

export const CommandMenuItemNumberInput = ({
  id,
  label,
  Icon,
  value,
  onChange,
  onValidate,
  placeholder,
}: CommandMenuItemNumberInputProps) => (
  <CommandMenuItemTextInput
    id={id}
    label={label}
    Icon={Icon}
    value={value}
    placeholder={placeholder}
    onChange={(text) => onChange(castAsNumberOrNull(text))}
    isValueValid={(text) =>
      canBeCastAsNumberOrNull(text) &&
      (onValidate?.(castAsNumberOrNull(text)) ?? true)
    }
  />
);
