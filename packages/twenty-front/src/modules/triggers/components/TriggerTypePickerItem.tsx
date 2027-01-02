import { type ReactNode } from 'react';

import { CommandMenuItem } from '@/command-menu/components/CommandMenuItem';
import { SelectableListItem } from '@/ui/layout/selectable-list/components/SelectableListItem';

type TriggerTypePickerItemProps = {
  id: string;
  label: string;
  description?: string;
  startIcon: ReactNode;
  disabled?: boolean;
  onSelect: () => void;
};

export const TriggerTypePickerItem = ({
  id,
  label,
  description,
  startIcon,
  disabled = false,
  onSelect,
}: TriggerTypePickerItemProps) => (
  <SelectableListItem itemId={id} onEnter={disabled ? undefined : onSelect}>
    <CommandMenuItem
      id={id}
      label={label}
      description={description}
      LeftComponent={startIcon}
      disabled={disabled}
      onClick={onSelect}
    />
  </SelectableListItem>
);
