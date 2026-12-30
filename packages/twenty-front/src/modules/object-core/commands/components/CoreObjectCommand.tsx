import { type IconComponent } from 'twenty-ui/icon';

import { CommandMenuItem } from '@/command-menu/components/CommandMenuItem';
import { SelectableListItem } from '@/ui/layout/selectable-list/components/SelectableListItem';

type CoreObjectCommandProps = {
  id: string;
  label: string;
  Icon: IconComponent;
  onClick: () => void;
};

export const CoreObjectCommand = ({
  id,
  label,
  Icon,
  onClick,
}: CoreObjectCommandProps) => (
  <SelectableListItem itemId={id} onEnter={onClick}>
    <CommandMenuItem id={id} label={label} Icon={Icon} onClick={onClick} />
  </SelectableListItem>
);
